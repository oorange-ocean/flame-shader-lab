import type { FlamePreset } from "../types";

export const sootySmokePlume: FlamePreset = {
  id: "sooty_smoke_plume",
  name: "Sooty Plume · 浓烟",
  nameEn: "Sooty Plume",
  category: "fantasy",
  description: "不完全燃烧的黑色浓烟：底部火核明亮，上方烟柱几乎不发光但强烈吸光，黑烟靠遮挡后方火光显形。适合探索“灼烧”“熄弱”等负面状态或压抑、消耗类的关系视觉。会在清亮火焰与浓烟之间缓慢呼吸切换。",
  technique: "Raymarch: emission-absorption volume",
  techTags: ["Raymarching","Volumetric","Gyroid FBM","Soot","Blackbody"],
  sourceLabel: "改编自 Shadertoy: Voxel flame (al-ro, MIT)",
  sourceUrl: "https://www.shadertoy.com/view/dsKfWR",
  parameters: {
    speed: 0.9,
    turbulence: 0.8,
    colorInner: "#ffd98c",
    colorOuter: "#ff5a1f",
    wind: 0,
    scale: 1,
    intensity: 1.1,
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
  
  // 视觉模型改编自 al-ro 的 dsKfWR（MIT）：发射-吸收体积 + gyroid FBM + blackbody 色阶。
  // 原作用 cubemap 存半拉格朗日流体模拟（WebGL2 专属），这里用程序化密度场替代。
  
  mat2 rotate2d(float a) {
      float c = cos(a);
      float s = sin(a);
      return mat2(c, -s, s, c);
  }
  
  float hash12(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  
  // gyroid 噪声（来自原作 Cube A）：纯 sin/cos 点积，无 hash，非常便宜
  float gyroid(vec3 p, float f) {
      return dot(sin(p * 0.5), cos(p.zxy * 1.23) * f) / 6.0;
  }
  
  // 每层旋转 45 度并放大 1.93 倍（原作 fbmScale），预乘好的常量矩阵
  // 位移场用 2 层（低频足够），细节团块用 3 层——层数是最大的性能旋钮
  float fbm2(vec3 p) {
      mat3 m = mat3(1.3647, 1.3647, 0.0, -1.3647, 1.3647, 0.0, 0.0, 0.0, 1.93);
      float res = gyroid(p, 1.0);
      p = m * p;
      res += gyroid(p, 0.5);
      return res;
  }
  
  float fbm3(vec3 p) {
      mat3 m = mat3(1.3647, 1.3647, 0.0, -1.3647, 1.3647, 0.0, 0.0, 0.0, 1.93);
      float res = gyroid(p, 1.0);
      p = m * p;
      res += gyroid(p, 0.5);
      p = m * p;
      res += gyroid(p, 0.25);
      return res;
  }
  
  // 程序化烟羽密度场。局部坐标：底部在原点，y 向上 0~6.4
  float plumeDensity(vec3 p, float t, float sootFall, out float heat) {
      float y = p.y;
  
      // 对流：噪声域向下平移 -> 烟向上流；横向位移随高度展开（烟越高越散）
      vec3 q = p * (0.85 + 0.35 * u_turbulence);
      q.y -= t * 1.7;
      float w1 = fbm2(q) * 1.25;
      float w2 = fbm2(q.zxy + vec3(5.2, 1.3, -3.7)) * 1.25;
      float spread = smoothstep(0.4, 5.0, y);
      p.xz += vec2(w1, w2) * (0.5 + 0.9 * u_turbulence) * (0.7 + 2.0 * spread);
      p.x += 0.25 * sin(0.4 * t + y * 0.5);
  
      // 轮廓：底部火核球体 + 向上展宽的烟柱
      float baseD = length(p - vec3(0.0, 0.7, 0.0)) - 1.05;
      float colR = mix(0.7, 1.6, smoothstep(0.8, 5.6, y));
      float colD = length(p.xz) - colR;
      colD = max(colD, y - 6.4);
      colD = max(colD, -y);
      float d = min(baseD, colD);
  
      // 密度：轮廓内侧 + 噪声侵蚀出团块（对比拉大，烟才有内部明暗结构）
      float clump = fbm3(q * 2.2 + vec3(0.0, -0.6 * t, 0.0));
      float dens = smoothstep(0.3, -0.5, d);
      dens *= clamp(0.55 + 1.4 * clump, 0.0, 1.0);
      dens *= 1.0 - smoothstep(5.0, 6.4, y);
  
      // 温度：底部核心最热，随高度冷却；冷却速率由 sootFall 控制
      // （浓烟相位火焰矮、清亮相位火舌能舔到烟柱上部，呼吸切换靠这里显形）
      heat = clamp(1.3 - y * sootFall + 0.45 * clump, 0.0, 1.0);
      heat *= smoothstep(0.5, -0.6, d);
      return dens;
  }
  
  // 无噪声的粗轮廓（与 plumeDensity 的形状保持同步）：用于空场跳过
  float shellDist(vec3 p) {
      float baseD = length(p - vec3(0.0, 0.7, 0.0)) - 1.05;
      float colR = mix(0.7, 1.6, smoothstep(0.8, 5.6, p.y));
      float colD = length(p.xz) - colR;
      colD = max(colD, p.y - 6.4);
      colD = max(colD, -p.y);
      return min(baseD, colD);
  }
  
  // slab method 包围盒求交，返回 (tNear, tFar)
  vec2 intersectAABB(vec3 org, vec3 dir, vec3 bMin, vec3 bMax) {
      vec3 inv = 1.0 / (dir + vec3(1e-6));
      vec3 t1 = (bMin - org) * inv;
      vec3 t2 = (bMax - org) * inv;
      vec3 tMin = min(t1, t2);
      vec3 tMax = max(t1, t2);
      return vec2(max(max(tMin.x, tMin.y), tMin.z), min(min(tMax.x, tMax.y), tMax.z));
  }
  
  vec3 acesFilm(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  
  void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / u_resolution.y;
      vec2 mouse = (u_mouse * 2.0 - 1.0) * vec2(1.4, 0.6);
      float t = u_time * u_speed;
  
      // 呼吸切换：清亮火焰 <-> 浓烟（对应原作的 mode），偏向浓烟侧
      float sootiness = 0.62 + 0.38 * sin(t * 0.3);
      // 温度随高度的衰减率：浓烟相位火焰矮（烟多），清亮相位火舌高
      float sootFall = mix(0.3, 0.56, sootiness);
  
      vec3 flameBase = vec3(0.0, -3.0, 0.0);
      vec3 ro = vec3(0.0, 0.2, -8.2);
      vec3 rd = normalize(vec3(uv, 1.5));
  
      // 相机绕烟羽中心旋转（一次性旋转射线，比每步旋转采样点便宜）
      float yaw = mouse.x + sin(t * 0.12) * 0.15;
      vec3 pivot = flameBase + vec3(0.0, 3.2, 0.0);
      ro -= pivot;
      ro.xz = rotate2d(yaw) * ro.xz;
      rd.xz = rotate2d(yaw) * rd.xz;
      ro.yz = rotate2d(mouse.y * 0.4) * ro.yz;
      rd.yz = rotate2d(mouse.y * 0.4) * rd.yz;
      ro += pivot;
  
      float s = max(u_scale, 0.35);
  
      // 包围盒裁剪：只在烟羽附近行进（局部 x,z∈[-3.6,3.6]、y∈[0,6.6] 映射回世界）
      vec3 bMin = flameBase + vec3(-3.6, 0.0, -3.6) * s;
      vec3 bMax = flameBase + vec3(3.6, 6.6, 3.6) * s;
      vec2 seg = intersectAABB(ro, rd, bMin, bMax);
      seg.x = max(seg.x, 0.0);
  
      vec3 col = vec3(0.0);
      vec3 trans = vec3(1.0);
  
      if (seg.x < seg.y) {
          const int STEPS = 36;
          float ds = (seg.y - seg.x) / float(STEPS);
          float z = seg.x + ds * hash12(gl_FragCoord.xy);   // 抖动起点，压制分层条纹
  
          for (int i = 0; i < STEPS; i++) {
              vec3 p = ro + rd * z;
              z += ds;
              vec3 local = (p - flameBase) / s;
              local.x -= u_wind * local.y * 0.35;
  
              // 空场跳过：粗轮廓 + 最大 warp 位移的保守边界，外侧不算噪声
              float spread = smoothstep(0.4, 5.0, local.y);
              float margin = 0.4 + (0.6 + 1.1 * u_turbulence) * (0.7 + 2.0 * spread);
              if (shellDist(local) > margin) {
                  continue;
              }
  
              float heat = 0.0;
              float dens = plumeDensity(local, t, sootFall, heat);
  
              if (dens > 0.004) {
                  // 烟：低温高密度区几乎不发光但强吸光（黑烟靠遮挡后方火光显形）
                  float soot = smoothstep(0.66, 0.3, heat) * sootiness;
  
                  vec3 hotCol = mix(u_color_outer * 0.55, u_color_outer, smoothstep(0.12, 0.45, heat));
                  hotCol = mix(hotCol, u_color_inner, smoothstep(0.45, 0.8, heat));
                  hotCol = mix(hotCol, vec3(1.0, 0.97, 0.88), smoothstep(0.82, 0.98, heat));
  
                  float emit = dens * pow(heat, 2.0) * (1.0 - 0.92 * soot);
                  // 烟粒的微弱环境反光，让黑烟在背景上也有轮廓
                  vec3 ambient = vec3(0.05, 0.055, 0.068) * dens * soot;
  
                  float sigma = dens * mix(2.4, 13.0, soot);
                  col += trans * (hotCol * emit * 9.0 + ambient) * ds;
                  trans *= exp(-sigma * ds);
  
                  if (max(trans.x, max(trans.y, trans.z)) < 0.004) {
                      break;
                  }
              }
          }
      }
  
      // 背景与合成（背景色沿用原作）
      vec3 bg = 0.2 * vec3(0.1, 0.15, 0.25);
      bg *= 1.0 - 0.4 * length(uv * vec2(0.7, 0.9));
      col = col * u_intensity + bg * trans;
  
      col = acesFilm(col);
      col = pow(col, vec3(0.4545));
  
      vec2 screenUV = gl_FragCoord.xy / u_resolution.xy;
      float edgeMask = smoothstep(0.0, 0.08, screenUV.x) * (1.0 - smoothstep(0.92, 1.0, screenUV.x)) *
                       smoothstep(0.0, 0.08, screenUV.y) * (1.0 - smoothstep(0.92, 1.0, screenUV.y));
  
      gl_FragColor = vec4(col * edgeMask, 1.0);
  }`,
};
