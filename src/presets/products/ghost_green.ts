import type { FlamePreset } from "../types";

export const ghostGreen: FlamePreset = {
  id: "ghost_green",
  name: "幽林冷火 · 荧光绿",
  nameEn: "Wisp Ghost Green",
  category: "fantasy",
  description: "魔法荒野中漂浮而出的精灵冷火。荧光绿与魅影紫3D云团随机漂移、幻化莫测，散发着极其神秘的林地魔力。",
  parameters: {
    speed: 1.4,
    turbulence: 1,
    colorInner: "#39ff14",
    colorOuter: "#8b008b",
    wind: -0.2,
    scale: 1,
    intensity: 1.1,
  },
  shaderCode: `precision mediump float;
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
  
  vec4 safe_tanh(vec4 x) {
      vec4 cx = clamp(x, 0.0, 10.0);
      vec4 e2 = exp(2.0 * cx);
      return (e2 - 1.0) / (e2 + 1.0);
  }
  
  void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / u_resolution.y;
      float t = u_time * u_speed;
      vec3 dir = normalize(vec3(uv, -1.4));
      float z = 0.0;
      float d = 0.0;
      vec4 O = vec4(0.0);
      
      for (int i = 0; i < 45; i++) {
          vec3 p = z * dir;
          p.z += 4.5 + cos(t * 0.8 + p.y * 0.5) * 0.4;
          p.y -= 0.5;
          
          float mAngle = (u_mouse.x - 0.5) * 3.0;
          float cosM = cos(mAngle); float sinM = sin(mAngle);
          p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
          
          p *= (1.5 / max(u_scale, 0.1));
          
          // Spooky center drift
          float ghostDrift = sin(t * 1.5 + p.y) * 0.25;
          p.x -= ghostDrift + u_wind * (p.y + 0.8) * 0.5;
          
          float twist = p.y * 0.7 - t * 1.3;
          float cosT = cos(twist); float sinT = sin(twist);
          p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
          
          float expansion = max(p.y * 0.1 + 1.1, 0.1);
          p.xz /= expansion;
          
          float freq = 2.4;
          for (int j = 0; j < 4; j++) {
              float f = freq * u_turbulence;
              p += cos((p.yzx - vec3(t * 10.0, t, freq)) * f) / freq;
              freq /= 0.55;
          }
          
          d = 0.015 + abs(length(p.xz) + p.y * 0.25 - 0.45) / 7.2;
          
          vec4 xorCol = sin(z / 3.0 + vec4(2.0, 8.0, 4.0, 0.0)) + 1.1;
          float colorRamp = clamp(dot(xorCol.rgb, vec3(0.333)) * 0.5, 0.0, 1.0);
          float glow = 0.65 + dot(xorCol.rgb, vec3(0.333)) * 0.35;
          vec3 col = mix(u_color_outer, u_color_inner, colorRamp);
          
          O += vec4(col * glow, xorCol.a) / d;
          z += d;
      }
      
      O = safe_tanh(O * u_intensity / 1000.0);
      
      vec2 normCoord = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, normCoord.x) * smoothstep(1.0, 0.92, normCoord.x) *
                       smoothstep(0.0, 0.08, normCoord.y) * smoothstep(1.0, 0.92, normCoord.y);
      
      gl_FragColor = vec4(O.rgb * edgeMask, O.a * edgeMask);
  }`,
};
