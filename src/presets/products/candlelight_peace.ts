import type { FlamePreset } from "../types";

export const candlelightPeace: FlamePreset = {
  id: "candlelight_peace",
  name: "烛火 · 宁静泪滴",
  nameEn: "Candlelight Peace",
  category: "transit",
  description: "一缕静静燃烧的3D烛光。精细高尚的3D泪滴状外壳在空中微弱地左右微摆，底部闪烁幽蓝，顶部温馨泛橘，守护着宁静的专注力。",
  parameters: {
    speed: 0.5,
    turbulence: 0.3,
    colorInner: "#ff9900",
    colorOuter: "#0033ff",
    wind: 0,
    scale: 1.2,
    intensity: 0.9,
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
      vec3 dir = normalize(vec3(uv, -1.6));
      float z = 0.0;
      float d = 0.0;
      vec4 O = vec4(0.0);
      
      for (int i = 0; i < 45; i++) {
          vec3 p = z * dir;
          p.z += 4.8;
          p.y -= 0.4;
          
          float mAngle = (u_mouse.x - 0.5) * 1.5;
          float cosM = cos(mAngle); float sinM = sin(mAngle);
          p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
          
          p *= (1.8 / max(u_scale, 0.1));
          
          // Gentle flame sway
          float sway = sin(t * 2.0 + p.y * 1.5) * 0.08 * max(0.0, p.y + 0.4);
          p.x -= sway + u_wind * (p.y + 0.5) * 0.3;
          
          float twist = p.y * 0.25 - t * 0.3;
          float cosT = cos(twist); float sinT = sin(twist);
          p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
          
          // Tear drop expansion taper
          float expansion = max(p.y * 0.3 + 1.2, 0.3);
          p.xz /= expansion;
          
          float freq = 1.2;
          for (int j = 0; j < 3; j++) {
              float f = freq * u_turbulence;
              p += cos((p.yzx - vec3(t * 3.0, t, freq)) * f) / freq;
              freq /= 0.7;
          }
          
          d = 0.015 + abs(length(p.xz) + p.y * 0.45 - 0.35) / 8.0;
          
          float heightMix = clamp((p.y + 0.3) * 1.5, 0.0, 1.0);
          vec3 col = mix(u_color_outer, u_color_inner, heightMix);
          
          vec4 xorCol = sin(z / 3.0 + vec4(7.0, 2.0, 3.0, 0.0)) + 1.1;
          float glow = 0.65 + dot(xorCol.rgb, vec3(0.333)) * 0.35;
          O += vec4(col * glow, xorCol.a) / d;
          z += d;
      }
      
      O = safe_tanh(O * u_intensity / 1300.0);
      
      vec2 normCoord = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, normCoord.x) * smoothstep(1.0, 0.92, normCoord.x) *
                       smoothstep(0.0, 0.08, normCoord.y) * smoothstep(1.0, 0.92, normCoord.y);
      
      gl_FragColor = vec4(O.rgb * edgeMask, O.a * edgeMask);
  }`,
};
