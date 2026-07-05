import type { FlamePreset } from "../types";

export const glassFlame: FlamePreset = {
  id: "glass_flame",
  name: "Glass Flame · 琉璃焰",
  nameEn: "Glass Flame",
  category: "fantasy",
  description: "玻璃般澄澈通透的火苗：对 SDF 取 abs 后射线在火焰薄壳附近减速堆积，用步数密度当亮度，天然产生折射体般的透明层次。适合探索轻盈、通透、冥想类的状态视觉。注意：原作为 CC BY-NC-SA 3.0（禁止商用），仅限 lab 内研究参考，不可直接进产品。",
  technique: "Raymarch: abs(SDF) glow / step-count luminance",
  techTags: ["Raymarching","Glass","Translucent","CC BY-NC-SA"],
  sourceLabel: "改编自 Shadertoy: Flame (XT95, CC BY-NC-SA 3.0)",
  sourceUrl: "https://www.shadertoy.com/view/MdX3zr",
  parameters: {
    speed: 1,
    turbulence: 0.8,
    colorInner: "#1a80ff",
    colorOuter: "#ff8019",
    wind: 0,
    scale: 1,
    intensity: 1,
  },
  shaderCode: `precision highp float;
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
  
  // 改编自 XT95 的 "Flame"（MdX3zr, CC BY-NC-SA 3.0，禁止商用）。
  // 玻璃质感的来源：scene 对 flame SDF 取 abs，射线不会命中表面而是在薄壳附近
  // 减速堆积迭代次数，glow = i/64 把步数密度直接当亮度。
  
  float noise(vec3 p) {
      vec3 i = floor(p);
      vec4 a = dot(i, vec3(1.0, 57.0, 21.0)) + vec4(0.0, 57.0, 21.0, 78.0);
      vec3 f = cos((p - i) * 3.14159265) * (-0.5) + 0.5;
      a = mix(sin(cos(a) * a), sin(cos(1.0 + a) * (1.0 + a)), f.x);
      a.xy = mix(a.xz, a.yw, f.y);
      return mix(a.x, a.y, f.z);
  }
  
  float sphere(vec3 p, vec4 spr) {
      return length(spr.xyz - p) - spr.w;
  }
  
  float flame(vec3 p) {
      float s = max(u_scale, 0.35);
      vec3 q = p / s;
      q.x -= u_wind * (q.y + 2.0) * 0.3;
  
      float d = sphere(q * vec3(1.0, 0.5, 1.0), vec4(0.0, -1.0, 0.0, 1.0));
      float amp = 0.25 * (0.4 + 0.75 * u_turbulence);
      float t = u_time * u_speed * 2.0;
      return (d + (noise(q + vec3(0.0, t, 0.0)) + noise(q * 3.0) * 0.5) * amp * q.y) * s;
  }
  
  vec4 raymarch(vec3 org, vec3 dir) {
      float d = 0.0;
      float glow = 0.0;
      float eps = 0.02;
      vec3 p = org;
      bool glowed = false;
  
      // 原作每步对 flame() 求值两次（scene 内一次 + glow 判断一次，同一点），
      // 这里合并为一次，速度翻倍，glow 序号偏移 1/64 视觉无差
      for (int i = 0; i < 64; i++) {
          float f = flame(p);
          d = min(100.0 - length(p), abs(f)) + eps;
          if (d > eps) {
              if (f < 0.0) {
                  glowed = true;
              }
              if (glowed) {
                  glow = float(i) / 64.0;
              }
          }
          p += d * dir;
      }
      return vec4(p, glow);
  }
  
  void main() {
      vec2 v = -1.0 + 2.0 * gl_FragCoord.xy / u_resolution.xy;
      v.x *= u_resolution.x / u_resolution.y;
  
      vec3 org = vec3(0.0, -2.0, 4.0);
      vec3 dir = normalize(vec3(v.x * 1.6, -v.y, -1.5));
  
      // 鼠标水平环绕（默认位置不旋转，保持原作构图）
      float yaw = (u_mouse.x - 0.5) * 2.4;
      float cy = cos(yaw);
      float sy = sin(yaw);
      mat2 rotY = mat2(cy, -sy, sy, cy);
      org.xz = rotY * org.xz;
      dir.xz = rotY * dir.xz;
  
      vec4 hit = raymarch(org, dir);
      float glow = hit.w;
  
      // 原作按高度从暖色渐向冷色（p.y*0.02+0.4），映射到业务色
      vec3 col = mix(u_color_outer, u_color_inner, clamp(hit.y * 0.02 + 0.4, 0.0, 1.0));
      float a = pow(clamp(glow * 2.0, 0.0, 2.0), 4.0);
      vec3 color = col * a * u_intensity;
  
      vec2 screenUV = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, screenUV.x) * (1.0 - smoothstep(0.92, 1.0, screenUV.x)) *
                       smoothstep(0.0, 0.08, screenUV.y) * (1.0 - smoothstep(0.92, 1.0, screenUV.y));
  
      gl_FragColor = vec4(color * edgeMask, clamp(a, 0.0, 1.0) * edgeMask);
  }`,
};
