import type { FlamePreset } from "../types";

export const transitMistBlue: FlamePreset = {
  id: "transit_mist_blue",
  name: "流日之焰 · 雾蓝",
  nameEn: "Transit Mist Blue",
  category: "transit",
  description: "流日行运带来的冷静、幽静雾蓝色，具有治愈心灵与沉淀情绪的作用。3D星云星流缓慢聚散，犹如流动在夜空中的静谧极光之火。",
  parameters: {
    speed: 0.6,
    turbulence: 0.7,
    colorInner: "#00ffff",
    colorOuter: "#4b0082",
    wind: -0.1,
    scale: 1,
    intensity: 1,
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
          p.z += 4.5 + cos(t * 0.3) * 0.3;
          p.y -= 0.5;
          
          float mAngle = (u_mouse.x - 0.5) * 2.5;
          float cosM = cos(mAngle); float sinM = sin(mAngle);
          p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
          
          p *= (1.4 / max(u_scale, 0.1));
          p.x -= u_wind * (p.y + 0.6) * 0.4;
          
          float twist = p.y * 0.3 + t * 0.6;
          float cosT = cos(twist); float sinT = sin(twist);
          p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
          
          float expansion = max(p.y * 0.15 + 1.1, 0.2);
          p.xz /= expansion;
          
          float freq = 1.8;
          for (int j = 0; j < 4; j++) {
              float f = freq * u_turbulence;
              p += cos((p.yzx - vec3(t * 6.0, t, freq)) * f) / freq;
              freq /= 0.65;
          }
          
          d = 0.015 + abs(length(p.xz) + p.y * 0.28 - 0.55) / 6.5;
          
          vec4 xorCol = sin(z / 3.5 + vec4(2.0, 5.0, 8.0, 0.0)) + 1.1;
          float colorRamp = clamp(dot(xorCol.rgb, vec3(0.333)) * 0.5, 0.0, 1.0);
          float glow = 0.65 + dot(xorCol.rgb, vec3(0.333)) * 0.35;
          vec3 col = mix(u_color_outer, u_color_inner, colorRamp);
          
          O += vec4(col * glow, xorCol.a) / d;
          z += d;
      }
      
      O = safe_tanh(O * u_intensity / 1100.0);
      
      vec2 normCoord = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, normCoord.x) * smoothstep(1.0, 0.92, normCoord.x) *
                       smoothstep(0.0, 0.08, normCoord.y) * smoothstep(1.0, 0.92, normCoord.y);
      
      gl_FragColor = vec4(O.rgb * edgeMask, O.a * edgeMask);
  }`,
};
