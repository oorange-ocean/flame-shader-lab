import React, { useEffect, useRef } from "react";
import type { ShadertoyRenderPass } from "../presets";

interface ShaderCanvasProps {
  shaderCode: string;
  commonCode?: string;
  renderPasses?: ShadertoyRenderPass[];
  parameters: {
    speed: number;
    turbulence: number;
    colorInner: string;
    colorOuter: string;
    wind: number;
    scale: number;
    intensity: number;
  };
  paused?: boolean;
  transparent?: boolean;
  timeOffset?: number;
  className?: string;
  onCompileError?: (error: string | null) => void;
  onCompileSuccess?: () => void;
  onFpsChange?: (fps: number) => void;
}

const VERTEX_SHADER_SOURCE = `
attribute vec2 position;
void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

const SHADERTOY_UNIFORMS = `
uniform vec3 iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform float iFrameRate;
uniform int iFrame;
uniform float iChannelTime[4];
uniform vec3 iChannelResolution[4];
uniform vec4 iMouse;
uniform vec4 iDate;
uniform float iSampleRate;
uniform sampler2D iChannel0;
uniform sampler2D iChannel1;
uniform sampler2D iChannel2;
uniform sampler2D iChannel3;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_speed;
uniform float u_turbulence;
uniform vec3 u_color_inner;
uniform vec3 u_color_outer;
uniform float u_wind;
uniform float u_scale;
uniform float u_intensity;
`;

const createShadertoyNoiseTexture = (gl: WebGLRenderingContext) => {
  const size = 256;
  const data = new Uint8Array(size * size * 4);

  const wrap = (value: number, period: number) => ((value % period) + period) % period;
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const hash = (x: number, y: number, period: number) => {
    const xi = wrap(x, period);
    const yi = wrap(y, period);
    let n = Math.imul(xi, 374761393) ^ Math.imul(yi, 668265263) ^ Math.imul(period, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const valueNoise = (x: number, y: number, period: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = fade(x - x0);
    const ty = fade(y - y0);
    const a = hash(x0, y0, period);
    const b = hash(x0 + 1, y0, period);
    const c = hash(x0, y0 + 1, period);
    const d = hash(x0 + 1, y0 + 1, period);
    return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
  };
  const fbmNoise = (u: number, v: number) => {
    let value = 0;
    let amplitude = 0.55;
    let weight = 0;
    for (let octave = 0; octave < 4; octave++) {
      const period = 16 * (1 << octave);
      value += valueNoise(u * period, v * period, period) * amplitude;
      weight += amplitude;
      amplitude *= 0.5;
    }
    return value / weight;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const value = Math.round(fbmNoise(x / size, y / size) * 255);
      const offset = (y * size + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }

  const texture = gl.createTexture();
  if (!texture) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
};

const hexToRgbVec3 = (hex: string): [number, number, number] => {
  const cleanHex = hex.replace("#", "");
  const num = parseInt(cleanHex, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return [
    isNaN(r) ? 1.0 : r,
    isNaN(g) ? 0.5 : g,
    isNaN(b) ? 0.0 : b,
  ];
};

const normalizeShadertoyCode = (code: string) =>
  code
    .replace(/\u200B/g, "")
    .replace(/\btexture\s*\(/g, "texture2D(");

const buildShadertoyFragmentSource = (code: string, commonCode = "") => {
  const normalizedCode = normalizeShadertoyCode(code);
  const normalizedCommon = normalizeShadertoyCode(commonCode);
  const hasMain = /void\s+main\s*\(/.test(normalizedCode);

  if (hasMain) {
    return normalizedCode;
  }

  return `precision mediump float;
${SHADERTOY_UNIFORMS}
${normalizedCommon}
${normalizedCode}

void main() {
    vec4 fragColor = vec4(0.0);
    mainImage(fragColor, gl_FragCoord.xy);
    gl_FragColor = fragColor;
}
`;
};

const compileProgram = (gl: WebGLRenderingContext, fragmentSource: string) => {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  if (!vs) throw new Error("Unable to create vertex shader.");
  gl.shaderSource(vs, VERTEX_SHADER_SOURCE);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(vs) || "Vertex shader compile error.";
    gl.deleteShader(vs);
    throw new Error(error);
  }

  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!fs) {
    gl.deleteShader(vs);
    throw new Error("Unable to create fragment shader.");
  }
  gl.shaderSource(fs, fragmentSource);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(fs) || "Fragment shader compile error.";
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error(error);
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error("Unable to create shader program.");
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program) || "Shader linking error.";
    gl.deleteProgram(program);
    throw new Error(error);
  }

  return program;
};

interface RenderTargetPair {
  width: number;
  height: number;
  textures: [WebGLTexture, WebGLTexture];
  framebuffers: [WebGLFramebuffer, WebGLFramebuffer];
  readIndex: 0 | 1;
}

interface MultiPassRuntime {
  passes: ShadertoyRenderPass[];
  programs: Map<string, WebGLProgram>;
  targets: Map<string, RenderTargetPair>;
  width: number;
  height: number;
}

const deleteTarget = (gl: WebGLRenderingContext, target: RenderTargetPair) => {
  target.textures.forEach((texture) => gl.deleteTexture(texture));
  target.framebuffers.forEach((framebuffer) => gl.deleteFramebuffer(framebuffer));
};

const createTarget = (gl: WebGLRenderingContext, width: number, height: number): RenderTargetPair => {
  const makeTexture = () => {
    const texture = gl.createTexture();
    if (!texture) throw new Error("Unable to create render texture.");
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };

  const makeFramebuffer = (texture: WebGLTexture) => {
    const framebuffer = gl.createFramebuffer();
    if (!framebuffer) throw new Error("Unable to create framebuffer.");
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`Framebuffer is incomplete: ${status}`);
    }
    return framebuffer;
  };

  const textureA = makeTexture();
  const textureB = makeTexture();
  const framebufferA = makeFramebuffer(textureA);
  const framebufferB = makeFramebuffer(textureB);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  return {
    width,
    height,
    textures: [textureA, textureB],
    framebuffers: [framebufferA, framebufferB],
    readIndex: 0,
  };
};

const deleteMultiPassRuntime = (gl: WebGLRenderingContext, runtime: MultiPassRuntime | null) => {
  if (!runtime) return;
  runtime.programs.forEach((program) => gl.deleteProgram(program));
  runtime.targets.forEach((target) => deleteTarget(gl, target));
};

export default function ShaderCanvas({
  shaderCode,
  commonCode,
  renderPasses,
  parameters,
  paused = false,
  transparent = false,
  timeOffset = 0,
  className = "",
  onCompileError,
  onCompileSuccess,
  onFpsChange,
}: ShaderCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const multiPassRef = useRef<MultiPassRuntime | null>(null);
  const bufferRef = useRef<WebGLBuffer | null>(null);
  const noiseTextureRef = useRef<WebGLTexture | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const elapsedSecondsRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const lastDeltaSecondsRef = useRef(0);
  const frameIndexRef = useRef(0);
  const fpsFrameCountRef = useRef(0);
  const fpsWindowStartRef = useRef<number | null>(null);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const pausedRef = useRef(paused);
  const isDraggingRef = useRef(false);
  const latestParamsRef = useRef(parameters);

  useEffect(() => {
    latestParamsRef.current = parameters;
  }, [parameters]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const stopDragging = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener("mouseup", stopDragging);
    window.addEventListener("blur", stopDragging);
    return () => {
      window.removeEventListener("mouseup", stopDragging);
      window.removeEventListener("blur", stopDragging);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl = glRef.current;
    if (!gl) {
      gl = (canvas.getContext("webgl", { alpha: true, depth: false, antialias: true }) ||
        canvas.getContext("experimental-webgl", { alpha: true, depth: false, antialias: true })) as WebGLRenderingContext | null;
      if (!gl) {
        onCompileError?.("WebGL context not supported in this browser.");
        return;
      }
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      glRef.current = gl;
      noiseTextureRef.current = createShadertoyNoiseTexture(gl);
    }

    try {
      if (programRef.current) {
        gl.deleteProgram(programRef.current);
        programRef.current = null;
      }
      deleteMultiPassRuntime(gl, multiPassRef.current);
      multiPassRef.current = null;

      if (renderPasses && renderPasses.length > 0) {
        const programs = new Map<string, WebGLProgram>();
        for (const pass of renderPasses) {
          const source = buildShadertoyFragmentSource(pass.code, commonCode);
          programs.set(pass.id, compileProgram(gl, source));
        }
        multiPassRef.current = {
          passes: renderPasses,
          programs,
          targets: new Map(),
          width: 0,
          height: 0,
        };
      } else {
        programRef.current = compileProgram(gl, shaderCode);
      }

      onCompileSuccess?.();
      onCompileError?.(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn("Shader compilation error:\n", message);
      onCompileError?.(message);
    }
  }, [shaderCode, commonCode, renderPasses]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const gl = glRef.current;
      if (!gl) return;
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const displayWidth = Math.max(1, Math.round(width * window.devicePixelRatio));
        const displayHeight = Math.max(1, Math.round(height * window.devicePixelRatio));
        if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
          canvas.width = displayWidth;
          canvas.height = displayHeight;
          gl.viewport(0, 0, canvas.width, canvas.height);
          const runtime = multiPassRef.current;
          if (runtime) {
            runtime.targets.forEach((target) => deleteTarget(gl, target));
            runtime.targets.clear();
            runtime.width = 0;
            runtime.height = 0;
          }
        }
      }
    });

    resizeObserver.observe(container);

    const ensureVertexBuffer = (gl: WebGLRenderingContext) => {
      let buffer = bufferRef.current;
      if (!buffer) {
        buffer = gl.createBuffer();
        if (!buffer) return null;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        bufferRef.current = buffer;
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      }
      return buffer;
    };

    const bindVertexBuffer = (gl: WebGLRenderingContext, program: WebGLProgram) => {
      if (!ensureVertexBuffer(gl)) return;
      const positionLocation = gl.getAttribLocation(program, "position");
      if (positionLocation !== -1) {
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
      }
    };

    const bindSharedUniforms = (gl: WebGLRenderingContext, program: WebGLProgram, deltaSeconds: number) => {
      const time = elapsedSecondsRef.current + timeOffset;
      const params = latestParamsRef.current;
      const innerRgb = hexToRgbVec3(params.colorInner);
      const outerRgb = hexToRgbVec3(params.colorOuter);
      const now = new Date();
      const secondsSinceMidnight = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;

      const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
      const timeLocation = gl.getUniformLocation(program, "u_time");
      const mouseLocation = gl.getUniformLocation(program, "u_mouse");
      const shadertoyResolutionLocation = gl.getUniformLocation(program, "iResolution");
      const shadertoyTimeLocation = gl.getUniformLocation(program, "iTime");
      const shadertoyTimeDeltaLocation = gl.getUniformLocation(program, "iTimeDelta");
      const shadertoyFrameRateLocation = gl.getUniformLocation(program, "iFrameRate");
      const shadertoyFrameLocation = gl.getUniformLocation(program, "iFrame");
      const shadertoyMouseLocation = gl.getUniformLocation(program, "iMouse");
      const shadertoyChannelResolutionLocation = gl.getUniformLocation(program, "iChannelResolution");
      const shadertoyChannelTimeLocation = gl.getUniformLocation(program, "iChannelTime");
      const shadertoyDateLocation = gl.getUniformLocation(program, "iDate");
      const shadertoySampleRateLocation = gl.getUniformLocation(program, "iSampleRate");

      if (resolutionLocation) gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      if (timeLocation) gl.uniform1f(timeLocation, time);
      if (mouseLocation) gl.uniform2f(mouseLocation, mouseRef.current[0], mouseRef.current[1]);
      if (shadertoyResolutionLocation) gl.uniform3f(shadertoyResolutionLocation, canvas.width, canvas.height, 1.0);
      if (shadertoyTimeLocation) gl.uniform1f(shadertoyTimeLocation, time);
      if (shadertoyTimeDeltaLocation) gl.uniform1f(shadertoyTimeDeltaLocation, deltaSeconds);
      if (shadertoyFrameRateLocation) gl.uniform1f(shadertoyFrameRateLocation, deltaSeconds > 0 ? 1 / deltaSeconds : 60);
      if (shadertoyFrameLocation) gl.uniform1i(shadertoyFrameLocation, frameIndexRef.current);
      if (shadertoyMouseLocation) {
        const mouseX = mouseRef.current[0] * canvas.width;
        const mouseY = mouseRef.current[1] * canvas.height;
        gl.uniform4f(shadertoyMouseLocation, mouseX, mouseY, isDraggingRef.current ? mouseX : 0.0, isDraggingRef.current ? mouseY : 0.0);
      }
      if (shadertoyChannelResolutionLocation) {
        gl.uniform3fv(shadertoyChannelResolutionLocation, new Float32Array([
          canvas.width, canvas.height, 1,
          canvas.width, canvas.height, 1,
          canvas.width, canvas.height, 1,
          canvas.width, canvas.height, 1,
        ]));
      }
      if (shadertoyChannelTimeLocation) {
        gl.uniform1fv(shadertoyChannelTimeLocation, new Float32Array([time, time, time, time]));
      }
      if (shadertoyDateLocation) {
        gl.uniform4f(shadertoyDateLocation, now.getFullYear(), now.getMonth() + 1, now.getDate(), secondsSinceMidnight);
      }
      if (shadertoySampleRateLocation) gl.uniform1f(shadertoySampleRateLocation, 44100);

      const speedLoc = gl.getUniformLocation(program, "u_speed");
      const turbLoc = gl.getUniformLocation(program, "u_turbulence");
      const colorInnerLoc = gl.getUniformLocation(program, "u_color_inner");
      const colorOuterLoc = gl.getUniformLocation(program, "u_color_outer");
      const windLoc = gl.getUniformLocation(program, "u_wind");
      const scaleLoc = gl.getUniformLocation(program, "u_scale");
      const intensityLoc = gl.getUniformLocation(program, "u_intensity");

      if (speedLoc) gl.uniform1f(speedLoc, params.speed);
      if (turbLoc) gl.uniform1f(turbLoc, params.turbulence);
      if (colorInnerLoc) gl.uniform3f(colorInnerLoc, innerRgb[0], innerRgb[1], innerRgb[2]);
      if (colorOuterLoc) gl.uniform3f(colorOuterLoc, outerRgb[0], outerRgb[1], outerRgb[2]);
      if (windLoc) gl.uniform1f(windLoc, params.wind);
      if (scaleLoc) gl.uniform1f(scaleLoc, params.scale);
      if (intensityLoc) gl.uniform1f(intensityLoc, params.intensity);
    };

    const bindTextureToChannel = (gl: WebGLRenderingContext, program: WebGLProgram, channel: number, texture: WebGLTexture | null) => {
      const location = gl.getUniformLocation(program, `iChannel${channel}`);
      if (!location || !texture) return;
      gl.activeTexture(gl.TEXTURE0 + channel);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(location, channel);
    };

    const ensureMultiPassTargets = (gl: WebGLRenderingContext, runtime: MultiPassRuntime) => {
      if (runtime.width === canvas.width && runtime.height === canvas.height && runtime.targets.size > 0) return;

      runtime.targets.forEach((target) => deleteTarget(gl, target));
      runtime.targets.clear();
      runtime.width = canvas.width;
      runtime.height = canvas.height;

      for (const pass of runtime.passes) {
        if (pass.type === "buffer") {
          runtime.targets.set(pass.id, createTarget(gl, canvas.width, canvas.height));
        }
      }
    };

    const resolveInputTexture = (runtime: MultiPassRuntime, pass: ShadertoyRenderPass, channel: number) => {
      const input = pass.inputs?.find((item) => item.channel === channel);
      if (!input || input.source === "noise") return noiseTextureRef.current;

      const targetId = input.source === "self" ? pass.id : input.passId;
      if (!targetId) return noiseTextureRef.current;
      const target = runtime.targets.get(targetId);
      return target ? target.textures[target.readIndex] : noiseTextureRef.current;
    };

    const drawProgram = (
      gl: WebGLRenderingContext,
      program: WebGLProgram,
      deltaSeconds: number,
      runtime?: MultiPassRuntime,
      pass?: ShadertoyRenderPass
    ) => {
      gl.useProgram(program);
      bindVertexBuffer(gl, program);
      bindSharedUniforms(gl, program, deltaSeconds);

      if (runtime && pass) {
        for (let channel = 0; channel < 4; channel++) {
          bindTextureToChannel(gl, program, channel, resolveInputTexture(runtime, pass, channel));
        }
      } else {
        bindTextureToChannel(gl, program, 0, noiseTextureRef.current);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const render = (timestamp: number) => {
      const gl = glRef.current;
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp;
      }
      const deltaSeconds = Math.min((timestamp - lastFrameTimeRef.current) / 1000, 0.1);
      lastFrameTimeRef.current = timestamp;
      lastDeltaSecondsRef.current = deltaSeconds;

      if (!pausedRef.current) {
        elapsedSecondsRef.current += deltaSeconds;
        frameIndexRef.current += 1;
      }

      if (!fpsWindowStartRef.current) {
        fpsWindowStartRef.current = timestamp;
      }
      fpsFrameCountRef.current += 1;
      const fpsWindowMs = timestamp - fpsWindowStartRef.current;
      if (fpsWindowMs >= 500) {
        onFpsChange?.(Math.round((fpsFrameCountRef.current * 1000) / fpsWindowMs));
        fpsFrameCountRef.current = 0;
        fpsWindowStartRef.current = timestamp;
      }

      if (gl) {
        const rect = container.getBoundingClientRect();
        const targetWidth = Math.max(1, Math.round(rect.width * window.devicePixelRatio));
        const targetHeight = Math.max(1, Math.round(rect.height * window.devicePixelRatio));
        if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          gl.viewport(0, 0, canvas.width, canvas.height);
          const runtime = multiPassRef.current;
          if (runtime) {
            runtime.targets.forEach((target) => deleteTarget(gl, target));
            runtime.targets.clear();
            runtime.width = 0;
            runtime.height = 0;
          }
        }

        const runtime = multiPassRef.current;
        if (runtime) {
          ensureMultiPassTargets(gl, runtime);
          for (const pass of runtime.passes) {
            const program = runtime.programs.get(pass.id);
            if (!program) continue;

            if (pass.type === "buffer") {
              const target = runtime.targets.get(pass.id);
              if (!target) continue;
              const writeIndex = (1 - target.readIndex) as 0 | 1;
              gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffers[writeIndex]);
              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              drawProgram(gl, program, lastDeltaSecondsRef.current, runtime, pass);
              target.readIndex = writeIndex;
            } else {
              gl.bindFramebuffer(gl.FRAMEBUFFER, null);
              gl.viewport(0, 0, canvas.width, canvas.height);
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              drawProgram(gl, program, lastDeltaSecondsRef.current, runtime, pass);
            }
          }
        } else if (programRef.current) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          drawProgram(gl, programRef.current, lastDeltaSecondsRef.current);
        }
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      resizeObserver.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [onFpsChange, timeOffset]);

  useEffect(() => {
    return () => {
      const gl = glRef.current;
      if (gl) {
        if (bufferRef.current) {
          gl.deleteBuffer(bufferRef.current);
          bufferRef.current = null;
        }
        if (programRef.current) {
          gl.deleteProgram(programRef.current);
          programRef.current = null;
        }
        deleteMultiPassRuntime(gl, multiPassRef.current);
        multiPassRef.current = null;
        if (noiseTextureRef.current) {
          gl.deleteTexture(noiseTextureRef.current);
          noiseTextureRef.current = null;
        }
      }
    };
  }, []);

  const updateMouseUniform = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1.0 - (e.clientY - rect.top) / rect.height;
    mouseRef.current = [x, y];
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    isDraggingRef.current = true;
    updateMouseUniform(e);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    updateMouseUniform(e);
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div
      id="canvas-container"
      ref={containerRef}
      className={`relative w-full h-full flex items-center justify-center select-none overflow-hidden ${
        transparent ? "bg-transparent" : "bg-slate-950"
      } ${className}`}
    >
      {!transparent && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,80,0,0.06)_0%,transparent_70%)] pointer-events-none" />
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing relative z-10"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
}
