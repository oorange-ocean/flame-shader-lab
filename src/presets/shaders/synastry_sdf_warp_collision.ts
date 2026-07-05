import type { FlamePreset } from "../types";

export const synastrySdfWarpCollision: FlamePreset = {
  id: "synastry_sdf_warp_collision",
  name: "SDF Warp Collision · 合盘牵引",
  nameEn: "SDF Warp Collision",
  category: "fantasy",
  description: "用于验证合盘里的靠近、牵引、接触和共燃。两团体积火球共享一个 raymarch 场：接近时羽流顶部先被浮力牵引弯向对方（SDF domain warp），接触区对流加速、火体抬高并形成白金色共燃核，最后才用小 k 平滑并集缝合密度场，避免黏土感。",
  technique: "Raymarch: dual SDF + buoyancy warp",
  techTags: ["Raymarching","SDF Warp","Smooth Union","Reaction Core"],
  sourceLabel: "内部合盘实验（火球结构来自 WcK3Rt）",
  sourceUrl: "https://www.shadertoy.com/view/WcK3Rt",
  parameters: {
    speed: 0.82,
    turbulence: 0.9,
    colorInner: "#fff6c7",
    colorOuter: "#ff5a1f",
    wind: 0,
    scale: 1,
    intensity: 1.15,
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
  
  // 单团火球（结构取自 WcK3Rt：底部球体 + 上升火柱，噪声沿径向位移）
  // boost = 接触区能量增益：火体拉高、噪声纵向拉伸（羽流上升感）、振幅增强
  float flameSDF(vec3 p, float t, float boost) {
      float radius = 1.5 / max(u_scale, 0.2);
      float height = 6.2 + boost * 2.6;
  
      vec3 dir = p;
      float liftMask = smoothstep(-4.0, 1.0, p.y) * 0.42 + 0.08;
      vec3 np = p;
      np.y /= 1.0 + boost * 0.6;
      float n = blendedNoise(np, t) * liftMask * (1.0 + boost * 0.3);
      p += n * dir;
  
      float sphere = length(p) - radius * (1.0 + boost * 0.12);
      float column = length(p.xz);
      column -= (1.0 - smoothstep(0.0, height, p.y)) * radius;
      column = max(column, p.y - height);
      column = max(column, -p.y);
  
      return min(sphere, column);
  }
  
  // 双焰共享场：浮力牵引 warp -> 各自求 SDF -> 小 k 平滑并集 -> 接触反应
  // wA: A 焰占比（用于颜色归属）; react: 共燃核强度
  float mapFlames(vec3 p, float t, float sep, float pull, float contact, out float wA, out float react) {
      vec3 cA = vec3(-sep, -2.2, 0.0);
      vec3 cB = vec3(sep, -2.2, 0.0);
  
      // 接触带权重：两球之间的竖直片区最强
      float gw = exp(-p.x * p.x / max(sep * 0.8 + 0.35, 0.35));
      // 高度权重：羽流越高越容易被对方的上升气流带偏（宏观浮力伪装的关键）
      float hw = clamp((p.y + 2.2) * 0.16, 0.0, 1.0);
      hw *= hw;
  
      // domain warp：把采样域向外推，等价于火体向内弯向对方
      float bend = pull * (0.2 + 0.8 * hw) * (0.45 + 0.55 * gw) * min(sep, 2.2) * 1.1;
  
      vec3 pA = p - cA;
      vec3 pB = p - cB;
      pA.x -= bend;
      pB.x += bend;
  
      float boost = contact * gw;
      float dA = flameSDF(pA, t, boost);
      float dB = flameSDF(pB, t + 7.7, boost);
  
      // 平滑并集：k 随接近度增大，但整体克制，融合感主要来自 warp 而非 smin
      float k = 0.3 + 0.9 * contact;
      float h = clamp(0.5 + 0.5 * (dB - dA) / k, 0.0, 1.0);
      float d = mix(dB, dA, h) - k * h * (1.0 - h);
      // 颜色归属用固定小 k：几何可以柔，焰色要分明，避免橙蓝互补混成灰
      wA = clamp(0.5 + 0.5 * (dB - dA) / 0.35, 0.0, 1.0);
  
      // 接触反应：两个场同时贴近表面或重叠处，形成共燃核（gw 把反应限制在接触带附近）
      react = contact * gw * smoothstep(0.6, -0.5, max(dA, dB));
      d -= react * 0.25;
  
      return d;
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
  
      // 相遇-牵引-融合-分离 的循环
      float cycle = 0.5 - 0.5 * cos(t * 0.4);
      float approach = smoothstep(0.02, 0.98, cycle);
      float R = 1.5 / max(u_scale, 0.2);
      float sep = R * mix(2.1, 0.5, approach);
      float sepN = sep / R;
      float pull = smoothstep(2.0, 0.95, sepN);
      float contact = smoothstep(1.35, 0.62, sepN);
  
      vec3 ro = vec3(0.0, 0.0, -11.0);
      vec3 rd = normalize(vec3(uv, 1.0));
      float z = 0.0;
      float acc = 0.0;
      float accA = 0.0;
      float accR = 0.0;
      vec3 p = ro;
  
      for (int i = 0; i < 50; i++) {
          p = ro + rd * z;
          p.xz = rotate2d(mouse.x + sin(t * 0.22) * 0.1) * p.xz;
          p.yz = rotate2d(mouse.y * 0.5) * p.yz;
          p.x -= u_wind * (p.y + 2.2) * 0.18;
  
          float wA = 0.0;
          float react = 0.0;
          float d = mapFlames(p, t, sep, pull, contact, wA, react);
          d = 0.045 + abs(d) * 0.25;
          float g = 0.1 / d;
          acc += g;
          accA += g * wA;
          accR += g * react;
          z += d;
          if (z > 60.0) {
              break;
          }
      }
  
      float fA = accA / max(acc, 0.001);
      float fR = clamp(accR / max(acc, 0.001) * 1.5, 0.0, 1.0);
      // 归属模糊区（两场势均力敌）划给反应色，避免橙蓝互补混成灰
      fR = max(fR, contact * pow(1.0 - abs(fA * 2.0 - 1.0), 2.0));
  
      float glow = pow(acc, 2.0) / max(z * 120.0, 1.0);
      float heat = clamp(glow * 1.6 + p.y * 0.05, 0.0, 1.0);
      heat = pow(heat, 1.8);
  
      // A 焰用用户暖色，B 焰冷蓝，共燃核白金（红焰 x 蓝焰 = 蒸汽共振）
      vec3 rampA = mix(u_color_outer, u_color_inner, heat);
      vec3 rampB = mix(vec3(0.08, 0.24, 0.9), vec3(0.72, 0.9, 1.0), heat);
      vec3 rampR = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.88, 0.5), heat);
  
      vec3 ramp = mix(rampB, rampA, fA);
      ramp = mix(ramp, rampR, fR);
  
      vec3 ember = mix(vec3(0.2, 0.45, 1.0), vec3(1.0, 0.2, 0.04), fA);
      ember = mix(ember, vec3(1.0, 0.8, 0.35), fR);
      ember *= smoothstep(0.3, 1.2, glow) * 0.6;
  
      // 融合后整体能量翻倍，稍微压低曝光避免整团过曝发白
      vec3 color = safeTanh((ramp + ember) * glow * (1.5 - contact * 0.45 + fR * 0.55) * u_intensity);
  
      vec2 screenUV = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, screenUV.x) * (1.0 - smoothstep(0.92, 1.0, screenUV.x)) *
                       smoothstep(0.0, 0.08, screenUV.y) * (1.0 - smoothstep(0.92, 1.0, screenUV.y));
  
      gl_FragColor = vec4(color * edgeMask, edgeMask);
  }`,
};
