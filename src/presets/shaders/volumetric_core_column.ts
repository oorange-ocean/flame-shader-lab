import type { FlamePreset } from "../types";

export const volumetricCoreColumn: FlamePreset = {
  id: "volumetric_core_column",
  name: "Fireball · 火球",
  nameEn: "fire ball_yf",
  category: "fantasy",
  description: "适合探索火体从核心向外撑开的视觉方向：内部有空腔和透明感，外缘 glow 明显。后续可作为密度场碰撞原型的参考素材。",
  technique: "Raymarch: sphere + cylinder + glow",
  techTags: ["Raymarching","Sphere + cylinder","Glow"],
  sourceLabel: "Shadertoy: fire ball_yf",
  sourceUrl: "https://www.shadertoy.com/view/WcK3Rt",
  parameters: {
    speed: 0.8,
    turbulence: 0.75,
    colorInner: "#fff3a0",
    colorOuter: "#ff4a12",
    wind: 0,
    scale: 1.05,
    intensity: 1.05,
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
  
  mat2 rotate2d(float a) {
      float c = cos(a);
      float s = sin(a);
      return mat2(c, -s, s, c);
  }
  
  vec2 hash(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }
  
  float noise(vec2 p) {
      const float K1 = 0.366025404;
      const float K2 = 0.211324865;
  
      vec2 i = floor(p + (p.x + p.y) * K1);
      vec2 a = p - i + (i.x + i.y) * K2;
      vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec2 b = a - o + K2;
      vec2 c = a - 1.0 + 2.0 * K2;
  
      vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
      vec3 n = h * h * h * h * vec3(
          dot(a, hash(i)),
          dot(b, hash(i + o)),
          dot(c, hash(i + 1.0))
      );
  
      return dot(n, vec3(70.0));
  }
  
  float blendedNoise(vec3 p, float t) {
      float scale = mix(0.25, 0.55, clamp(u_turbulence, 0.0, 1.5));
      vec3 q1 = p;
      vec3 q2 = p;
      q1.y -= t * 8.0;
      q2.z += t * 8.0;
      return (noise(q1.xy * scale) + noise(q2.xz * scale)) * 0.5;
  }
  
  float flameMap(vec3 p) {
      float radius = 1.75 / max(u_scale, 0.2);
      float height = 8.5;
      p.xy += vec2(u_wind * p.y * 0.25, 2.0);
  
      vec3 dir = p;
      float liftMask = smoothstep(-4.0, 1.0, p.y) * 0.42 + 0.08;
      float n = blendedNoise(p, u_time * u_speed) * liftMask;
      p += n * dir;
  
      float sphere = length(p) - radius;
      float column = length(p.xz);
      column -= (1.0 - smoothstep(0.0, height, p.y)) * radius;
      column = max(column, p.y - height);
      column = max(column, -p.y);
  
      return min(sphere, column);
  }
  
  vec3 safeTanh(vec3 x) {
      vec3 cx = clamp(x, 0.0, 10.0);
      vec3 e2 = exp(2.0 * cx);
      return (e2 - 1.0) / (e2 + 1.0);
  }
  
  void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / u_resolution.y;
      vec2 mouse = (u_mouse * 2.0 - 1.0) * vec2(1.4, 0.8);
      float t = u_time * u_speed;
  
      vec3 ro = vec3(0.0, 0.0, -10.0);
      vec3 rd = normalize(vec3(uv, 1.0));
      float z = 0.0;
      float acc = 0.0;
      vec3 p = ro;
  
      for (int i = 0; i < 52; i++) {
          p = ro + rd * z;
          p.xz = rotate2d(mouse.x + sin(t * 0.25) * 0.12) * p.xz;
          p.yz = rotate2d(mouse.y * 0.55) * p.yz;
  
          float d = flameMap(p);
          d = 0.04 + abs(d) * 0.25;
          acc += 0.1 / d;
          z += d;
          if (z > 80.0) {
              break;
          }
      }
  
      float glow = pow(acc, 2.0) / max(z * 85.0, 1.0);
      float heat = clamp(glow * 7.0 + p.y * 0.08, 0.0, 1.0);
      vec3 ramp = mix(u_color_outer, u_color_inner, heat);
      vec3 ember = vec3(1.0, 0.2, 0.04) * smoothstep(0.25, 1.0, glow);
      vec3 color = safeTanh((ramp + ember) * glow * 2.2 * u_intensity);
  
      vec2 screenUV = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, screenUV.x) * (1.0 - smoothstep(0.92, 1.0, screenUV.x)) *
                       smoothstep(0.0, 0.08, screenUV.y) * (1.0 - smoothstep(0.92, 1.0, screenUV.y));
  
      gl_FragColor = vec4(color * edgeMask, edgeMask);
  }`,
};
