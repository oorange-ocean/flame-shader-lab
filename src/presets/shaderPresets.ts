import type { FlamePreset } from "./types";

export const SHADER_PRESETS: FlamePreset[] = [
  {
      id: "natal_red_gold",
      name: "3D Fire",
      nameEn: "3D Fire",
      category: "natal",
      description: "适合作为本命焰的基础母版：火形有体积感，中心明亮，外缘容易染色。可以优先用来探索赤金焰、红焰，以及“明燃”“炽烈”这类生命力很强的状态。",
      technique: "Raymarching",
      techTags: ["Raymarching", "Single pass", "Volumetric"],
      sourceLabel: "Shadertoy: 3D Fire",
      sourceUrl: "https://www.shadertoy.com/view/3XXSWS",
      parameters: {
        speed: 1.2,
        turbulence: 0.6,
        colorInner: "#ffd700",
        colorOuter: "#ff4500",
        wind: 0.0,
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
    },
  {
      id: "procedural_candle_flame",
      name: "Candle Flame · 烛焰",
      nameEn: "Candle Flame",
      category: "fantasy",
      description: "适合做更安静、仪式感更强的个人焰色。轮廓稳定，颜色层次清楚，适合探索“暗燃”“熄弱”，或今日焰色里轻微偏移后的低强度火苗。",
      technique: "2D Noise Mask",
      techTags: ["2D mask", "Noise texture", "Single pass"],
      sourceLabel: "Shadertoy: Candle Flame",
      sourceUrl: "https://www.shadertoy.com/view/Xd2BRc",
      parameters: {
        speed: 0.38,
        turbulence: 0.55,
        colorInner: "#fff2b8",
        colorOuter: "#ff6a18",
        wind: 0.0,
        scale: 1.05,
        intensity: 1.0,
      },
      shaderCode: `precision mediump float;
  uniform vec3 iResolution;
  uniform float iTime;
  uniform sampler2D iChannel0;
  uniform float u_speed;
  uniform float u_turbulence;
  uniform vec3 u_color_inner;
  uniform vec3 u_color_outer;
  uniform float u_wind;
  uniform float u_scale;
  uniform float u_intensity;
  
  const float pi = 3.14;
  const float flameEdgeWidth = 0.1;
  const float flameThinningFactor = 6.0;
  const float flameRampCenter = 0.15;
  const float flameBrightness = 2.25;
  const float bgVignetteSize = 1.3;
  const float bgJitterSpeed = 0.15;
  const float bgJitterPower = 0.16;
  const vec2 center = vec2(0.5, 0.5);
  const vec2 bgOffset = vec2(0.0, -0.1);
  const vec4 flameEdgeColor = vec4(0.0, 0.8, 1.0, 1.0);
  
  float circularVignette(in vec2 screenUV, in vec2 offset, in float scale)
  {
      return 1.0 - (length(screenUV - offset - center) / 0.5) / scale;
  }
  
  float circularVignette(in vec2 screenUV)
  {
      return circularVignette(screenUV, vec2(0.0), 1.0);
  }
  
  void mainImage(out vec4 fragColor, in vec2 fragCoord)
  {
      vec2 screenUV = fragCoord.xy / iResolution.xy;
      screenUV.x = 0.5 + (screenUV.x - 0.5) / max(u_scale, 0.45);
      screenUV.x -= u_wind * (1.0 - screenUV.y) * 0.04;
      float candleTime = iTime * mix(0.08, 0.42, smoothstep(0.1, 3.0, u_speed));
      float noiseScale = mix(11.5, 6.8, clamp(u_turbulence, 0.0, 1.5) / 1.5);
      vec2 flameUV1 = screenUV / noiseScale + candleTime * vec2(-0.06, -0.27);
      vec2 flameUV2 = screenUV / (noiseScale * 0.86) + candleTime * vec2(-0.03, -0.21) + center;
      float bgJitterTime = candleTime * bgJitterSpeed;
  
      vec2 bgJitter = vec2(
          texture2D(iChannel0, vec2(bgJitterTime, 0.0)).r - 0.5,
          texture2D(iChannel0, vec2(0.0, bgJitterTime)).r - 0.5
      );
  
      float bgScale = 1.0 + bgJitterPower / 2.0 - (bgJitter.x + 0.5) * bgJitterPower;
  
      vec4 bgColor = mix(
          vec4(0.0, 0.0, 0.05, 1.0),
          vec4(u_color_outer * 0.22 + vec3(0.08, 0.03, 0.02), 1.0),
          circularVignette(
              screenUV,
              bgJitter * bgJitterPower + bgOffset,
              bgScale * bgVignetteSize
          )
      );
  
      float fade = texture2D(iChannel0, flameUV1).r * texture2D(iChannel0, flameUV2).r;
      fade = clamp(fade + (1.0 - screenUV.y) * 0.8, 0.0, 1.0);
  
      if (abs(screenUV.x - 0.5) > 0.5 / flameThinningFactor)
      {
          fragColor = bgColor;
          return;
      }
      else
      {
          fade *= cos((screenUV.x - 0.5) * pi * flameThinningFactor);
      }
  
      if (screenUV.y < 0.5)
      {
          fade *= circularVignette(screenUV);
      }
      else
      {
          fade *= 1.0 - abs(screenUV.x - center.x) / 0.5;
      }
  
      vec4 flameColor;
      float rampCenter = flameRampCenter + bgJitter.x * 0.1;
      vec3 midColor = mix(u_color_outer, u_color_inner, 0.42);
      vec3 hotColor = mix(u_color_inner, vec3(1.0), 0.35);
  
      if (screenUV.y < rampCenter)
      {
          flameColor = mix(vec4(u_color_outer, 1.0), vec4(midColor, 1.0), screenUV.y / rampCenter);
      }
      else
      {
          flameColor = mix(vec4(midColor, 1.0), vec4(hotColor, 1.0), (screenUV.y - rampCenter) / (1.0 - rampCenter));
      }
  
      float clampVal = screenUV.y;
      if (fade < clampVal)
      {
          fragColor = bgColor;
          return;
      }
      else if (fade < clampVal + flameEdgeWidth)
      {
          fade = (fade - clampVal) / flameEdgeWidth;
          flameColor = mix(vec4(mix(u_color_outer, flameEdgeColor.rgb, 0.24), 1.0), flameColor, fade);
      }
      else
      {
          fade = 1.0;
      }
  
      flameColor *= flameBrightness * u_intensity * fade;
      flameColor.a = fade;
      fragColor = bgColor + flameColor;
  }
  
  void main()
  {
      mainImage(gl_FragColor, gl_FragCoord.xy);
  }`,
    },
  {
      id: "volumetric_core_column",
      name: "fireball",
      nameEn: "fire ball_yf",
      category: "fantasy",
      description: "适合探索火体从核心向外撑开的视觉方向：内部有空腔和透明感，外缘 glow 明显。后续可作为密度场碰撞原型的参考素材。",
      technique: "Raymarch: sphere + cylinder + glow",
      techTags: ["Raymarching", "Sphere + cylinder", "Glow"],
      sourceLabel: "Shadertoy: fire ball_yf",
      sourceUrl: "https://www.shadertoy.com/view/WcK3Rt",
      parameters: {
        speed: 0.8,
        turbulence: 0.75,
        colorInner: "#fff3a0",
        colorOuter: "#ff4a12",
        wind: 0.0,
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
    },
  {
      id: "emberlight_single_pass",
      name: "Emberlight 2 · 余烬",
      nameEn: "Emberlight 2",
      category: "fantasy",
      description: "适合探索余温、拖影和燃烧后残光：亮部厚重，边缘有反馈拖尾。后续可用于观察密度场融合后的残留光感。",
      technique: "Multi-pass",
      techTags: ["Multi-pass", "Feedback", "Bloom"],
      sourceLabel: "Shadertoy: Emberlight 2",
      sourceUrl: "https://www.shadertoy.com/view/w3lSR8",
      commonCode: `
  float hash(vec2 p)
  {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  
  float perlinNoise(vec2 st)
  {
      vec2 i = floor(st);
      vec2 f = fract(st);
      vec2 u = f * f * (3.0 - 2.0 * f);
  
      return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
      );
  }
  
  float fbm(vec2 st) {
      float value = 0.0;
      float amplitude = 0.5;
      float frequency = 1.0;
  
      for(int i = 0; i < 3; i++) {
          value += amplitude * perlinNoise(st * frequency);
          frequency *= 2.0;
          amplitude *= 0.5;
      }
      return value;
  }
  `,
      renderPasses: [
        {
          id: "emberlight_buffer_b",
          name: "Buffer B / Feedback Flame",
          type: "buffer",
          inputs: [{ channel: 0, source: "self" }],
          code: `
  const float PI                   = 3.14159265359;
  const float TWO_PI               = 6.28318530718;
  const int   NUM_PARTICLES        = 39;
  const float PARTICLE_SCALE       = 0.9;
  const float FEEDBACK_MIX_FACTOR  = .9330;
  const float VISCOSITY_FALLOFF    = 30.0;
  
  void mainImage(out vec4 O, in vec2 C)
  {
      vec2  uv = (C / iResolution.xy) * 2.0 - 1.0;
      uv.x    *= iResolution.x / iResolution.y;
      uv      /= max(u_scale, 0.35);
      float t  = iTime * 0.95;
  
      vec3 col = vec3(0.0);
  
      const float Y_CULL_THRESHOLD = 1.5;
  
      for (int i = 0; i < NUM_PARTICLES; ++i)
      {
          float id   = float(i) / float(NUM_PARTICLES);
          float seed = float(i) * 123.1;
          float pt   = fract(t + id);
  
          bool typeA = fract(sin(seed) * 43758.5453123) <
                       perlinNoise(vec2(seed, t));
  
          float startX;
          float startY = -1.2;
          float ySpeed;
  
          if (typeA)
          {
              startX = -0.15 +
                       0.03 * cos(id * TWO_PI + pt * (16.0 *
                       perlinNoise(vec2(t, id)))) +
                       0.3149 * perlinNoise(vec2(seed, t));
  
              ySpeed = 0.7 + 0.9 * abs(sin(id * PI + t));
          }
          else
          {
              startX = 0.08 * sin(id * TWO_PI + pt * 5.0) +
                       0.313 * perlinNoise(vec2(seed, t));
  
              ySpeed = 1.3 + 0.96 *
                       abs(cos(id * PI + t * 0.2) + 0.5);
          }
  
          float yOffset = pt * ySpeed;
          vec2  pos     = vec2(startX, startY + yOffset) *
                          PARTICLE_SCALE;
  
          if (pos.y > Y_CULL_THRESHOLD) continue;
  
          vec3 baseCol = mix(u_color_outer * 0.9,
                             mix(u_color_inner, vec3(1.0), 0.18), id);
  
          float d    = length(uv - pos);
          float visc = exp(-d * (2.0 + VISCOSITY_FALLOFF *
                                (0.1 + (1.353 - abs(pos.y)) /
                                2.8 + pow(pt, 4.0))));
  
          float fade = smoothstep(0.1, 0.40, pt * d);
  
          baseCol = baseCol * fade + baseCol / 6.0 + fade * mix(u_color_inner, vec3(1.0), 0.35) * 3.0;
          col    += baseCol * visc;
      }
  
      O = vec4(col, 1.0);
  
      float vign = pow(length(uv * 0.5), 1.0) * 0.0009118817;
      O.rgb += vign;
  
      float lum = length(O.rgb);
      vec3 tm  = mix(O.rgb / 1.5199187, sqrt(sqrt(O.rgb)),
                     smoothstep(0.0, 1.9, lum));
      O.rgb   = (tm + O.rgb) * 0.4;
  
      lum = length(O.rgb);
      tm  = mix(O.rgb / 1.399187, sqrt(sqrt(O.rgb)),
                smoothstep(0.1, 0.5, lum));
      O.rgb += tm;
  
      O.a = 1.0 - O.g / 5.0;
  
      vec4 prev = clamp(texture(iChannel0,
                     0.9997*C.xy / iResolution.xy), 0., .8);
  
      O.rgb = clamp(O.rgb * 1.98 + prev.rgb * pow(length(prev.rgb) * 0.54, 0.5) * FEEDBACK_MIX_FACTOR, 0.0, 1.2);
  }
  `,
        },
        {
          id: "emberlight_distortion",
          name: "Buffer B / Distortion",
          type: "buffer",
          inputs: [{ channel: 0, source: "self" }],
          code: `
  void mainImage(out vec4 O, in vec2 C) {
      vec2 st = C / iResolution.xy;
      vec2 uv = st * 2.0 - 1.0;
      float t = iTime * u_speed;
  
      vec2 prev = texture(iChannel0, st).rg - 0.5;
      vec2 flow = vec2(
          fbm(uv * 2.5 + vec2(t * 0.22, -t * 0.42)),
          fbm(uv * 2.5 + vec2(8.1 - t * 0.18, t * 0.36))
      ) - 0.5;
  
      vec2 velocity = mix(prev * 0.96, flow * 0.22, 0.18 + u_turbulence * 0.04);
      O = vec4(velocity + 0.5, 0.0, 1.0);
  }
  `,
        },
        {
          id: "emberlight_bloom",
          name: "Buffer C / Bloom",
          type: "buffer",
          inputs: [{ channel: 0, source: "buffer", passId: "emberlight_buffer_b" }],
          code: `
  void mainImage(out vec4 O, in vec2 C) {
      vec2 st = C / iResolution.xy;
      vec2 px = 1.0 / iResolution.xy;
      vec3 glow = vec3(0.0);
      float total = 0.0;
  
      for (int x = -2; x <= 2; x++) {
          for (int y = -2; y <= 2; y++) {
              vec2 offset = vec2(float(x), float(y));
              float dist = dot(offset, offset);
              float weight = exp(-dist * 0.22);
              vec3 sampleCol = texture(iChannel0, st + offset * px * 8.0).rgb;
              vec3 bright = max(sampleCol - vec3(0.32), vec3(0.0));
              glow += bright * weight;
              total += weight;
          }
      }
  
      glow /= max(total, 0.001);
      glow = min(glow * 1.18, vec3(1.65));
      O = vec4(glow, 1.0);
  }
  `,
        },
        {
          id: "emberlight_image",
          name: "Image / Composite",
          type: "image",
          inputs: [
            { channel: 0, source: "buffer", passId: "emberlight_buffer_b" },
            { channel: 1, source: "buffer", passId: "emberlight_distortion" },
            { channel: 2, source: "buffer", passId: "emberlight_bloom" },
          ],
          code: `
  float h(float n){return fract(sin(n)*43758.5453);}
  float n1(float t){float i=floor(t*501.043434);float f=fract(t*501.043434);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
  float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 softTone(vec3 c) {
      c = max(c, vec3(0.0));
      c = c / (vec3(1.0) + c * 0.72);
      return pow(clamp(c, 0.0, 1.0), vec3(0.92));
  }
  void mainImage(out vec4 O, in vec2 C) {
      vec2 st = C / iResolution.xy;
      vec3 bloom = texture(iChannel2, st).rgb;
      vec2 uv = st * 2.0 - 1.0;
      uv.x *= iResolution.x / iResolution.y;
  
      float noiseVal = fbm(uv * 2.0 + iTime * 0.5);
      vec2 shift = (texture(iChannel1, st).rg + (noiseVal * 0.02)) * 0.009;
      vec3 flame = texture(iChannel0, st + shift).rgb;
      float flameEnergy = max(max(flame.r, flame.g), flame.b);
      flame *= smoothstep(0.035, 0.16, flameEnergy);
      float bloomEnergy = max(max(bloom.r, bloom.g), bloom.b);
      bloom *= smoothstep(0.018, 0.14, bloomEnergy);
      vec3 warmBloom = bloom * mix(u_color_outer, u_color_inner, 0.35) * 1.55;
      float flameLuma = dot(flame, vec3(0.299, 0.587, 0.114));
      float auraMask = smoothstep(0.04, 0.7, flameLuma);
      vec3 col = flame * 1.12 + warmBloom * (1.45 - auraMask * 0.5);
      col = softTone(col);
      col *= 1.0 - smoothstep(0.9, 1.45, length(uv * vec2(0.72, 1.0))) * 0.45;
  
      O = vec4(col, 1.0);
  }
  `,
        },
      ],
      soundCode: `
  float hash(float n) {
      return fract(sin(n) * 43758.5453123);
  }
  
  float smoothNoise(float t) {
      float i = floor(t * 501.043434);
      float f = fract(t * 501.043434);
      float a = hash(i);
      float b = hash(i + 1.0);
      return mix(a, b, smoothstep(0.0, 1.0, f));
  }
  
  vec2 mainSound(int samp, float time) {
      float crackleFreq = 20.0;
      float t = time * crackleFreq;
  
      float trigger = step(0.85, hash(floor(t)));
      float decay = exp((-40.0 - 60.0 * smoothNoise(t)) * fract(t));
      float volume = smoothNoise(t) * pow(hash(floor(t) * 100.37) / 1.5, 2.0);
      float crackle = (hash(t * 123.45) - 0.5) * trigger * decay * volume * 0.62;
  
      return vec2(crackle);
  }
  `,
      parameters: {
        speed: 1.02,
        turbulence: 0.92,
        colorInner: "#fff7d0",
        colorOuter: "#ff6422",
        wind: 0.08,
        scale: 0.82,
        intensity: 1.35,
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
  
  float hash(float n) {
      return fract(sin(n) * 43758.5453);
  }
  
  float hash2(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  
  float noise(vec2 st) {
      vec2 i = floor(st);
      vec2 f = fract(st);
      vec2 u = f * f * (3.0 - 2.0 * f);
  
      return mix(
          mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
      );
  }
  
  float fbm(vec2 st) {
      float value = 0.0;
      float amplitude = 0.5;
      float frequency = 1.0;
  
      for (int i = 0; i < 4; i++) {
          value += amplitude * noise(st * frequency);
          frequency *= 2.0;
          amplitude *= 0.5;
      }
  
      return value;
  }
  
  float emberParticle(vec2 uv, float id, float t) {
      float seed = id * 123.1;
      float life = fract(t * (0.16 + 0.05 * hash(seed)) + id * 0.031);
      float sway = sin(life * 6.28318 + seed) * 0.12 + (hash(seed + 8.0) - 0.5) * 0.22;
      vec2 pos = vec2(sway + u_wind * life * 0.28, -0.95 + life * 1.85);
      float radius = mix(0.016, 0.045, hash(seed + 2.0)) * (1.0 - smoothstep(0.72, 1.0, life));
      float d = length((uv - pos) / vec2(1.0, 1.45));
      float spark = exp(-d * d / max(radius * radius, 0.0001));
      spark *= smoothstep(0.0, 0.18, life) * (1.0 - smoothstep(0.78, 1.0, life));
      spark *= step(0.42, hash(seed + floor(t * 2.0)));
      return spark;
  }
  
  void main() {
      vec2 st = gl_FragCoord.xy / u_resolution.xy;
      vec2 uv = st * 2.0 - 1.0;
      uv.x *= u_resolution.x / u_resolution.y;
  
      float t = u_time * u_speed;
      float scale = max(u_scale, 0.25);
      vec2 p = uv;
      p.x -= u_wind * (p.y + 0.9) * 0.26;
  
      float flow = fbm(vec2(p.x * 2.1, p.y * 1.15 - t * 1.35) * mix(1.5, 3.8, clamp(u_turbulence, 0.0, 1.5)));
      float fine = fbm(vec2(p.x * 7.0 + flow * 2.0, p.y * 4.0 - t * 3.2));
      float drift = sin(p.y * 4.8 + t * 1.7) * 0.08 + (flow - 0.5) * 0.22;
  
      float y = p.y + 1.02;
      float heightMask = smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(1.7, 2.05, y));
      float width = (0.42 - y * 0.13 + flow * 0.09) * scale;
      width = max(width, 0.045);
  
      float coreDistance = abs(p.x + drift) / width;
      float body = exp(-coreDistance * coreDistance * 2.65) * heightMask;
      float tongues = smoothstep(0.18, 0.95, fine + body * 0.32);
      float edge = smoothstep(1.45, 0.25, coreDistance);
      float density = clamp(body * (0.45 + tongues * 0.95) * edge, 0.0, 1.0);
  
      float hollow = smoothstep(0.52, 0.9, fbm(vec2(p.x * 5.2 + 7.0, p.y * 3.4 - t * 1.8)));
      density *= mix(1.0, 0.58, hollow * smoothstep(0.25, 1.25, y));
  
      float heat = clamp(density * 1.15 + (1.0 - coreDistance) * 0.28 + y * 0.08, 0.0, 1.0);
      vec3 flame = mix(u_color_outer, u_color_inner, heat);
      flame += vec3(1.0, 0.24, 0.04) * pow(max(density, 0.0), 2.6);
      flame *= density * 2.25;
  
      float bloom = pow(clamp(density, 0.0, 1.0), 2.0);
      vec3 col = flame + mix(u_color_outer, u_color_inner, 0.45) * bloom * 0.42;
  
      float sparks = 0.0;
      for (int i = 0; i < 34; i++) {
          sparks += emberParticle(uv, float(i), t);
      }
      col += mix(u_color_outer, u_color_inner, 0.7) * sparks * 1.2;
  
      float panelB = -1.0;
      float panelT = -0.86;
      bool panel = uv.y < panelT && uv.y >= panelB;
      if (panel) {
          vec3 baseCol = vec3(0.94);
          float delay = 0.5;
          float burnTime = max(t - delay, 0.0);
          float dist = distance(vec2(uv.x, uv.y * 1.5), vec2(0.0, panelT));
          float burnRadius = log(1.0 + burnTime) * 0.2;
          float burnEdge = smoothstep(burnRadius, burnRadius + 0.2, dist);
          float localY = (uv.y - panelB) / (panelT - panelB);
          float verticalFade = smoothstep(0.1, 1.0, localY);
          float burnPower = (1.0 - burnEdge) * verticalFade;
          col = mix(col, baseCol, 0.82);
          if (burnPower > 0.0) {
              vec3 burnCol = mix(baseCol, vec3(1.0, 0.2, 0.0), smoothstep(0.0, 0.3, burnPower));
              burnCol = mix(burnCol, vec3(0.0), smoothstep(0.3, 0.6, burnPower));
              burnCol = mix(burnCol, flame, smoothstep(0.6, 1.0, burnPower));
              float charNoise = step(0.86, hash2(floor(uv * 250.0 + t * 2.0)));
              col = mix(burnCol, flame, charNoise * smoothstep(0.7, 1.0, burnPower));
          }
      }
  
      vec3 bg = vec3(0.006, 0.008, 0.015) + u_color_outer * density * 0.08;
      col = bg + col * u_intensity;
  
      float vignette = smoothstep(1.45, 0.15, length(uv * vec2(0.72, 0.95)));
      gl_FragColor = vec4(col * vignette, 1.0);
  }`,
    },
  {
      id: "synastry_sdf_warp_collision",
      name: "SDF Warp Collision · 合盘牵引",
      nameEn: "SDF Warp Collision",
      category: "fantasy",
      description: "用于验证合盘里的靠近、牵引、接触和共燃。两团体积火球共享一个 raymarch 场：接近时羽流顶部先被浮力牵引弯向对方（SDF domain warp），接触区对流加速、火体抬高并形成白金色共燃核，最后才用小 k 平滑并集缝合密度场，避免黏土感。",
      technique: "Raymarch: dual SDF + buoyancy warp",
      techTags: ["Raymarching", "SDF Warp", "Smooth Union", "Reaction Core"],
      sourceLabel: "内部合盘实验（火球结构来自 WcK3Rt）",
      sourceUrl: "https://www.shadertoy.com/view/WcK3Rt",
      parameters: {
        speed: 0.82,
        turbulence: 0.9,
        colorInner: "#fff6c7",
        colorOuter: "#ff5a1f",
        wind: 0.0,
        scale: 1.0,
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
    },
  {
      id: "sooty_smoke_plume",
      name: "Sooty Plume · 浓烟",
      nameEn: "Sooty Plume",
      category: "fantasy",
      description: "不完全燃烧的黑色浓烟：底部火核明亮，上方烟柱几乎不发光但强烈吸光，黑烟靠遮挡后方火光显形。适合探索“灼烧”“熄弱”等负面状态或压抑、消耗类的关系视觉。会在清亮火焰与浓烟之间缓慢呼吸切换。",
      technique: "Raymarch: emission-absorption volume",
      techTags: ["Raymarching", "Volumetric", "Gyroid FBM", "Soot", "Blackbody"],
      sourceLabel: "改编自 Shadertoy: Voxel flame (al-ro, MIT)",
      sourceUrl: "https://www.shadertoy.com/view/dsKfWR",
      parameters: {
        speed: 0.9,
        turbulence: 0.8,
        colorInner: "#ffd98c",
        colorOuter: "#ff5a1f",
        wind: 0.0,
        scale: 1.0,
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
    }
];
