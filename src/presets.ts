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
