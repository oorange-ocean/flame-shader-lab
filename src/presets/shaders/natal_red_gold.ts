import type { FlamePreset } from "../types";

export const natalRedGold: FlamePreset = {
  id: "natal_red_gold",
  name: "3D Fire · 立体焰",
  nameEn: "3D Fire",
  category: "natal",
  description: "适合作为本命焰的基础母版：火形有体积感，中心明亮，外缘容易染色。可以优先用来探索赤金焰、红焰，以及“明燃”“炽烈”这类生命力很强的状态。",
  technique: "Raymarching",
  techTags: ["Raymarching","Single pass","Volumetric"],
  sourceLabel: "Shadertoy: 3D Fire",
  sourceUrl: "https://www.shadertoy.com/view/3XXSWS",
  parameters: {
    speed: 1.2,
    turbulence: 0.6,
    colorInner: "#ffd700",
    colorOuter: "#ff4500",
    wind: 0,
    scale: 1.1,
    intensity: 1.2,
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
      vec3 dir = normalize(vec3(uv, -1.5));
      float z = 0.0;
      float d = 0.0;
      vec4 O = vec4(0.0);
      
      for (int i = 0; i < 45; i++) {
          vec3 p = z * dir;
          p.z += 5.0 + cos(t * 0.5) * 0.5;
          p.y -= 0.6;
          
          float mAngle = (u_mouse.x - 0.5) * 3.14159;
          float cosM = cos(mAngle); float sinM = sin(mAngle);
          p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
          
          p *= (1.5 / max(u_scale, 0.1));
          p.x -= u_wind * (p.y + 0.8) * 0.5;
          
          float twist = p.y * 0.5 + t;
          float cosT = cos(twist); float sinT = sin(twist);
          p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
          
          float expansion = max(p.y * 0.12 + 1.0, 0.1);
          p.xz /= expansion;
          
          float freq = 2.0;
          for (int j = 0; j < 4; j++) {
              float f = freq * u_turbulence;
              p += cos((p.yzx - vec3(t * 10.0, t, freq)) * f) / freq;
              freq /= 0.6;
          }
          
          d = 0.01 + abs(length(p.xz) + p.y * 0.3 - 0.5) / 7.0;
          
          vec4 xorCol = sin(z / 3.0 + vec4(7.0, 2.0, 3.0, 0.0)) + 1.1;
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
