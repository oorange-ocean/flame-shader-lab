import type { FlamePreset } from "../types";

export const voidDarkness: FlamePreset = {
  id: "void_darkness",
  name: "暗能虚空 · 湮灭之焰",
  nameEn: "Void Dark Matter",
  category: "fantasy",
  description: "黑洞引力边界盘旋的虚空湮灭之火。黑洞核心吞噬一切光芒，外层在极强扭曲引力下形成耀眼的暗红/深紫吸积盘3D火焰环。",
  parameters: {
    speed: 1.8,
    turbulence: 1.2,
    colorInner: "#05010a",
    colorOuter: "#800080",
    wind: 0.1,
    scale: 1,
    intensity: 1.4,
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
      vec3 dir = normalize(vec3(uv, -1.3));
      float z = 0.0;
      float d = 0.0;
      vec4 O = vec4(0.0);
      
      for (int i = 0; i < 45; i++) {
          vec3 p = z * dir;
          p.z += 4.5;
          p.y -= 0.5;
          
          float mAngle = (u_mouse.x - 0.5) * 4.0;
          float cosM = cos(mAngle); float sinM = sin(mAngle);
          p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
          
          p *= (1.5 / max(u_scale, 0.1));
          
          // Accretion disk spinning spiral
          float radius = length(p.xz);
          float twist = -t * 1.5 - 2.5 / max(radius, 0.05) + p.y * 0.4;
          float cosT = cos(twist); float sinT = sin(twist);
          p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
          
          float expansion = max(p.y * 0.15 + 1.2, 0.2);
          p.xz /= expansion;
          
          float freq = 2.0;
          for (int j = 0; j < 4; j++) {
              float f = freq * u_turbulence;
              p += cos((p.yzx - vec3(t * 8.0, t * 1.2, freq)) * f) / freq;
              freq /= 0.6;
          }
          
          // Ring shape representing flat accretion disk
          float ring = abs(p.y) + abs(length(p.xz) - 0.8) / 3.0;
          d = 0.01 + ring / 6.0;
          
          float coreGrav = smoothstep(0.35, 1.2, length(p));
          vec3 col = mix(u_color_inner, u_color_outer, coreGrav);
          
          float boundary = smoothstep(0.6, 0.8, length(p.xz)) * smoothstep(1.1, 0.8, length(p.xz));
          col += vec3(0.9, 0.1, 0.6) * boundary * 1.5;
          
          vec4 xorCol = sin(z / 3.0 + vec4(7.0, 2.0, 3.0, 0.0)) + 1.1;
          float glow = 0.65 + dot(xorCol.rgb, vec3(0.333)) * 0.35;
          O += vec4(col * glow, xorCol.a) / d;
          
          z += d;
      }
      
      O = safe_tanh(O * u_intensity / 900.0);
      
      vec2 normCoord = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, normCoord.x) * smoothstep(1.0, 0.92, normCoord.x) *
                       smoothstep(0.0, 0.08, normCoord.y) * smoothstep(1.0, 0.92, normCoord.y);
      
      gl_FragColor = vec4(O.rgb * edgeMask, O.a * edgeMask);
  }`,
};
