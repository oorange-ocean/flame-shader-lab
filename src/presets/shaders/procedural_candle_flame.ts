import type { FlamePreset } from "../types";

export const proceduralCandleFlame: FlamePreset = {
  id: "procedural_candle_flame",
  name: "Candle Flame · 烛焰",
  nameEn: "Candle Flame",
  category: "fantasy",
  description: "适合做更安静、仪式感更强的个人焰色。轮廓稳定，颜色层次清楚，适合探索“暗燃”“熄弱”，或今日焰色里轻微偏移后的低强度火苗。",
  technique: "2D Noise Mask",
  techTags: ["2D mask","Noise texture","Single pass"],
  sourceLabel: "Shadertoy: Candle Flame",
  sourceUrl: "https://www.shadertoy.com/view/Xd2BRc",
  parameters: {
    speed: 0.38,
    turbulence: 0.55,
    colorInner: "#fff2b8",
    colorOuter: "#ff6a18",
    wind: 0,
    scale: 1.05,
    intensity: 1,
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
};
