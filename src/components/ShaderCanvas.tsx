import React, { useEffect, useRef } from "react";

interface ShaderCanvasProps {
  shaderCode: string;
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

// Simple Fullscreen Quad Vertex Shader (GLSL ES 1.00)
const VERTEX_SHADER_SOURCE = `
attribute vec2 position;
void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

const createShadertoyNoiseTexture = (gl: WebGLRenderingContext) => {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 1337;
  const nextRandom = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 24) & 255;
  };

  for (let i = 0; i < size * size; i++) {
    const value = nextRandom();
    const offset = i * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
    data[offset + 3] = 255;
  }

  const texture = gl.createTexture();
  if (!texture) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
};

// Helper to convert hex color (#ffffff) to normalized vec3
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

export default function ShaderCanvas({
  shaderCode,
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
  const bufferRef = useRef<WebGLBuffer | null>(null);
  const noiseTextureRef = useRef<WebGLTexture | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const elapsedSecondsRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const fpsFrameCountRef = useRef(0);
  const fpsWindowStartRef = useRef<number | null>(null);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const pausedRef = useRef(paused);
  const isDraggingRef = useRef(false);

  // Keep references to latest parameters so the rendering loop can access them without trigger effects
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

  // Track compilation parameters
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Initialize WebGL context with safe defaults
    let gl = glRef.current;
    if (!gl) {
      gl = (canvas.getContext("webgl", { alpha: true, depth: false, antialias: true }) ||
        canvas.getContext("experimental-webgl", { alpha: true, depth: false, antialias: true })) as WebGLRenderingContext | null;
      if (!gl) {
        console.error("WebGL not supported");
        if (onCompileError) onCompileError("WebGL context not supported in this browser.");
        return;
      }
      glRef.current = gl;
      noiseTextureRef.current = createShadertoyNoiseTexture(gl);
    }

    // Compile Vertex Shader using the correct constant: gl.VERTEX_SHADER
    const vs = gl.createShader(gl.VERTEX_SHADER);
    if (!vs) return;
    gl.shaderSource(vs, VERTEX_SHADER_SOURCE);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      console.error("Vertex Shader Compilation Error:", gl.getShaderInfoLog(vs));
      return;
    }

    // Compile Fragment Shader using the correct constant: gl.FRAGMENT_SHADER
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!fs) return;
    gl.shaderSource(fs, shaderCode);
    gl.compileShader(fs);

    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      const errorLog = gl.getShaderInfoLog(fs) || "Unknown fragment shader compile error";
      console.warn("Fragment Shader Compilation Error:\n", errorLog);
      if (onCompileError) onCompileError(errorLog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    // Link Program
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const errorLog = gl.getProgramInfoLog(program) || "Shader linking error";
      console.error("Shader Link Error:", errorLog);
      if (onCompileError) onCompileError(errorLog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
      return;
    }

    // Clean up individual shaders (once linked into a program, they are no longer needed separately)
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    // Swap Program safely
    if (programRef.current) {
      gl.deleteProgram(programRef.current);
    }
    programRef.current = program;

    // Report success
    if (onCompileSuccess) onCompileSuccess();
    if (onCompileError) onCompileError(null);

  }, [shaderCode]); // Recompile whenever shader code changes

  // Core Animation Loop and Resize Observer
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Robust resize handling with ResizeObserver (required for sidebars and container shifts)
    const resizeObserver = new ResizeObserver((entries) => {
      const gl = glRef.current;
      if (!gl) return;
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const displayWidth = Math.round(width * window.devicePixelRatio);
        const displayHeight = Math.round(height * window.devicePixelRatio);

        if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
          canvas.width = displayWidth;
          canvas.height = displayHeight;
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
      }
    });

    resizeObserver.observe(container);

    const render = (timestamp: number) => {
      const gl = glRef.current;
      const program = programRef.current;

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp;
      }
      const deltaSeconds = Math.min((timestamp - lastFrameTimeRef.current) / 1000, 0.1);
      lastFrameTimeRef.current = timestamp;

      if (!pausedRef.current) {
        elapsedSecondsRef.current += deltaSeconds;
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

      if (gl && program) {
        // Robust defensive resize fallback in the frame loop
        const rect = container.getBoundingClientRect();
        const targetWidth = Math.round(rect.width * window.devicePixelRatio);
        const targetHeight = Math.round(rect.height * window.devicePixelRatio);
        if (targetWidth > 0 && targetHeight > 0 && (canvas.width !== targetWidth || canvas.height !== targetHeight)) {
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          gl.viewport(0, 0, canvas.width, canvas.height);
        }

        // Clear canvas with beautiful transparent black
        gl.clearColor(0.0, 0.0, 0.0, 0.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(program);

        // Lazily create and bind the vertex buffer
        let buffer = bufferRef.current;
        if (!buffer) {
          buffer = gl.createBuffer();
          if (buffer) {
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
              gl.STATIC_DRAW
            );
            bufferRef.current = buffer;
          }
        } else {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        }

        // Enable and point the vertex attributes for this active program
        const positionLocation = gl.getAttribLocation(program, "position");
        if (positionLocation !== -1) {
          gl.enableVertexAttribArray(positionLocation);
          gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
        }

        // Bind standard Uniforms
        const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
        const timeLocation = gl.getUniformLocation(program, "u_time");
        const mouseLocation = gl.getUniformLocation(program, "u_mouse");
        const shadertoyResolutionLocation = gl.getUniformLocation(program, "iResolution");
        const shadertoyTimeLocation = gl.getUniformLocation(program, "iTime");
        const shadertoyMouseLocation = gl.getUniformLocation(program, "iMouse");
        const channel0Location = gl.getUniformLocation(program, "iChannel0");

        if (resolutionLocation) gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
        if (timeLocation) gl.uniform1f(timeLocation, elapsedSecondsRef.current + timeOffset);
        if (mouseLocation) gl.uniform2f(mouseLocation, mouseRef.current[0], mouseRef.current[1]);
        if (shadertoyResolutionLocation) gl.uniform3f(shadertoyResolutionLocation, canvas.width, canvas.height, 1.0);
        if (shadertoyTimeLocation) gl.uniform1f(shadertoyTimeLocation, elapsedSecondsRef.current + timeOffset);
        if (shadertoyMouseLocation) gl.uniform4f(shadertoyMouseLocation, mouseRef.current[0] * canvas.width, mouseRef.current[1] * canvas.height, 0.0, 0.0);
        if (channel0Location && noiseTextureRef.current) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, noiseTextureRef.current);
          gl.uniform1i(channel0Location, 0);
        }

        // Bind custom parameter Uniforms
        const speedLoc = gl.getUniformLocation(program, "u_speed");
        const turbLoc = gl.getUniformLocation(program, "u_turbulence");
        const colorInnerLoc = gl.getUniformLocation(program, "u_color_inner");
        const colorOuterLoc = gl.getUniformLocation(program, "u_color_outer");
        const windLoc = gl.getUniformLocation(program, "u_wind");
        const scaleLoc = gl.getUniformLocation(program, "u_scale");
        const intensityLoc = gl.getUniformLocation(program, "u_intensity");

        const params = latestParamsRef.current;
        const innerRgb = hexToRgbVec3(params.colorInner);
        const outerRgb = hexToRgbVec3(params.colorOuter);

        if (speedLoc) gl.uniform1f(speedLoc, params.speed);
        if (turbLoc) gl.uniform1f(turbLoc, params.turbulence);
        if (colorInnerLoc) gl.uniform3f(colorInnerLoc, innerRgb[0], innerRgb[1], innerRgb[2]);
        if (colorOuterLoc) gl.uniform3f(colorOuterLoc, outerRgb[0], outerRgb[1], outerRgb[2]);
        if (windLoc) gl.uniform1f(windLoc, params.wind);
        if (scaleLoc) gl.uniform1f(scaleLoc, params.scale);
        if (intensityLoc) gl.uniform1f(intensityLoc, params.intensity);

        // Draw the quad
        gl.drawArrays(gl.TRIANGLES, 0, 6);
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
  }, [onFpsChange, timeOffset]); // Run animation loop once on mount and when timing callbacks change

  // Cleanup WebGL resources on final unmount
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
    const y = 1.0 - (e.clientY - rect.top) / rect.height; // WebGL uses bottom-left as origin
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
      {/* Dynamic ambient background glow that is highly performant and safe */}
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
