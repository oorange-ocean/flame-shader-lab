export interface FlamePreset {
  id: string;
  name: string;
  nameEn: string;
  category: "natal" | "transit" | "synastry" | "fantasy";
  description: string;
  parameters: {
    speed: number;
    turbulence: number;
    colorInner: string;
    colorOuter: string;
    wind: number;
    scale: number;
    intensity: number;
  };
  shaderCode: string;
}

export const FLAME_PRESETS: FlamePreset[] = [
  {
    id: "natal_red_gold",
    name: "本命之焰 · 赤金",
    nameEn: "Natal Red-Gold",
    category: "natal",
    description: "天生闪耀的赤金色生命火焰，代表着蓬勃的创造力与坚定的自我意志。双螺旋涡流在3D空间中盘旋扭转，燃烧炽烈，生命力极强。",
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
      scale: 1.0,
      intensity: 1.0,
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
  },
  {
    id: "synastry_resonance",
    name: "关系之焰 · 蒸汽共鸣",
    nameEn: "Synastry Resonance",
    category: "synastry",
    description: "两团生命能量相遇时产生的「双螺旋蒸汽共鸣」。粉色与青绿色3D火焰交织旋转，交界处激起高频磁场涡流，充满浪漫的浪漫吸引力与互补张力。",
    parameters: {
      speed: 1.6,
      turbulence: 0.8,
      colorInner: "#e066ff", // Magenta
      colorOuter: "#00e5ee", // Cyan-Teal
      wind: 0.2,
      scale: 1.1,
      intensity: 1.3,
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
        p.z += 4.8 + sin(t * 0.6) * 0.3;
        p.y -= 0.6;
        
        float mAngle = (u_mouse.x - 0.5) * 3.5;
        float cosM = cos(mAngle); float sinM = sin(mAngle);
        p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
        
        p *= (1.6 / max(u_scale, 0.1));
        p.x -= u_wind * (p.y + 1.0) * 0.6;
        
        // Double-helix twisting effect in 3D
        float twist = p.y * 0.8 + sin(p.y * 1.5 - t * 1.2) * 0.5;
        float cosT = cos(twist); float sinT = sin(twist);
        p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
        
        float expansion = max(p.y * 0.22 + 0.9, 0.1);
        p.xz /= expansion;
        
        float freq = 2.2;
        for (int j = 0; j < 4; j++) {
            float f = freq * u_turbulence;
            p += cos((p.yzx - vec3(t * 8.0, t * 1.5, freq)) * f) / freq;
            freq /= 0.58;
        }
        
        // Twin peaks for relation resonance
        float twinOffset = 0.12 * cos(p.y * 3.0 - t * 2.0);
        d = 0.01 + abs(length(p.xz) - twinOffset + p.y * 0.4 - 0.45) / 7.5;
        
        // Dynamic interlaced color bands
        float stripes = sin(p.y * 4.0 - t * 3.0 + length(p.xz) * 5.0) * 0.5 + 0.5;
        vec3 col = mix(u_color_outer, u_color_inner, stripes);
        
        vec4 xorCol = sin(z / 3.0 + vec4(7.0, 2.0, 3.0, 0.0)) + 1.1;
        float glow = 0.65 + dot(xorCol.rgb, vec3(0.333)) * 0.35;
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
    id: "candlelight_peace",
    name: "烛火 · 宁静泪滴",
    nameEn: "Candlelight Peace",
    category: "transit",
    description: "一缕静静燃烧的3D烛光。精细高尚的3D泪滴状外壳在空中微弱地左右微摆，底部闪烁幽蓝，顶部温馨泛橘，守护着宁静的专注力。",
    parameters: {
      speed: 0.5,
      turbulence: 0.3,
      colorInner: "#ff9900", // Soft Amber
      colorOuter: "#0033ff", // Deep Blue base
      wind: 0.0,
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
  },
  {
    id: "ghost_green",
    name: "幽林冷火 · 荧光绿",
    nameEn: "Wisp Ghost Green",
    category: "fantasy",
    description: "魔法荒野中漂浮而出的精灵冷火。荧光绿与魅影紫3D云团随机漂移、幻化莫测，散发着极其神秘的林地魔力。",
    parameters: {
      speed: 1.4,
      turbulence: 1.0,
      colorInner: "#39ff14", // Acid Green
      colorOuter: "#8b008b", // Dark Violet
      wind: -0.2,
      scale: 1.0,
      intensity: 1.1,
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
        p.z += 4.5 + cos(t * 0.8 + p.y * 0.5) * 0.4;
        p.y -= 0.5;
        
        float mAngle = (u_mouse.x - 0.5) * 3.0;
        float cosM = cos(mAngle); float sinM = sin(mAngle);
        p.xz = mat2(cosM, -sinM, sinM, cosM) * p.xz;
        
        p *= (1.5 / max(u_scale, 0.1));
        
        // Spooky center drift
        float ghostDrift = sin(t * 1.5 + p.y) * 0.25;
        p.x -= ghostDrift + u_wind * (p.y + 0.8) * 0.5;
        
        float twist = p.y * 0.7 - t * 1.3;
        float cosT = cos(twist); float sinT = sin(twist);
        p.xz = mat2(cosT, -sinT, sinT, cosT) * p.xz;
        
        float expansion = max(p.y * 0.1 + 1.1, 0.1);
        p.xz /= expansion;
        
        float freq = 2.4;
        for (int j = 0; j < 4; j++) {
            float f = freq * u_turbulence;
            p += cos((p.yzx - vec3(t * 10.0, t, freq)) * f) / freq;
            freq /= 0.55;
        }
        
        d = 0.015 + abs(length(p.xz) + p.y * 0.25 - 0.45) / 7.2;
        
        vec4 xorCol = sin(z / 3.0 + vec4(2.0, 8.0, 4.0, 0.0)) + 1.1;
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
    name: "烛焰 · Shadertoy 纹理",
    nameEn: "Procedural Candle Flame",
    category: "fantasy",
    description: "尽量按 scarletshark 的 Procedural Candle Flame 复刻，保留 Shadertoy 的 iChannel0 噪声纹理采样、2D 蜡烛轮廓和蓝色边缘光。",
    parameters: {
      speed: 0.65,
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
    vec2 flameUV1 = screenUV / 9.25 + iTime * vec2(-0.06, -0.27);
    vec2 flameUV2 = screenUV / 8.0 + iTime * vec2(-0.03, -0.21) + center;
    float bgJitterTime = iTime * bgJitterSpeed;

    vec2 bgJitter = vec2(
        texture2D(iChannel0, vec2(bgJitterTime, 0.0)).r - 0.5,
        texture2D(iChannel0, vec2(0.0, bgJitterTime)).r - 0.5
    );

    float bgScale = 1.0 + bgJitterPower / 2.0 - (bgJitter.x + 0.5) * bgJitterPower;

    vec4 bgColor = mix(
        vec4(0.0, 0.0, 0.05, 1.0),
        vec4(0.35, 0.21, 0.15, 1.0),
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

    if (screenUV.y < rampCenter)
    {
        flameColor = mix(vec4(0.4, 0.4, 1.0, 1.0), vec4(1.0, 0.25, 0.05, 1.0), screenUV.y / rampCenter);
    }
    else
    {
        flameColor = mix(vec4(1.0, 0.25, 0.05, 1.0), vec4(1.0, 1.0, 0.8, 1.0), (screenUV.y - rampCenter) / (1.0 - rampCenter));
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
        flameColor = mix(flameEdgeColor, flameColor, fade);
    }
    else
    {
        fade = 1.0;
    }

    flameColor *= flameBrightness * fade;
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
    name: "体积火焰 · 熔核烟柱",
    nameEn: "Volumetric Core Column",
    category: "fantasy",
    description: "参考 Shadertoy 体积火焰写法改造的单通道 raymarch shader。它更像一束被噪声搅动的熔核烟柱，适合测试立体感、拖拽旋转和高能燃烧状态。",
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
    id: "void_darkness",
    name: "暗能虚空 · 湮灭之焰",
    nameEn: "Void Dark Matter",
    category: "fantasy",
    description: "黑洞引力边界盘旋的虚空湮灭之火。黑洞核心吞噬一切光芒，外层在极强扭曲引力下形成耀眼的暗红/深紫吸积盘3D火焰环。",
    parameters: {
      speed: 1.8,
      turbulence: 1.2,
      colorInner: "#05010a", // Void Black-Purple Core
      colorOuter: "#800080", // Intense Purple Accretion Disk
      wind: 0.1,
      scale: 1.0,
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
  },
];
