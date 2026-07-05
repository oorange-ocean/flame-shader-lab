import type { FlamePreset } from "./presets";

export type FlameParameters = FlamePreset["parameters"];

export type FlameStateId =
  | "bright"
  | "dim"
  | "shifted"
  | "resonant"
  | "burning"
  | "weak";

export type FlamePaletteRole = "本命焰色" | "今日偏移" | "关系反应";

export const ZODIAC_SIGNS = [
  { order: 1, name: "白羊", abbr: "羊", english: "Aries" },
  { order: 2, name: "金牛", abbr: "牛", english: "Taurus" },
  { order: 3, name: "双子", abbr: "双", english: "Gemini" },
  { order: 4, name: "巨蟹", abbr: "蟹", english: "Cancer" },
  { order: 5, name: "狮子", abbr: "狮", english: "Leo" },
  { order: 6, name: "处女", abbr: "处", english: "Virgo" },
  { order: 7, name: "天秤", abbr: "秤", english: "Libra" },
  { order: 8, name: "天蝎", abbr: "蝎", english: "Scorpio" },
  { order: 9, name: "射手", abbr: "射", english: "Sagittarius" },
  { order: 10, name: "摩羯", abbr: "摩", english: "Capricorn" },
  { order: 11, name: "水瓶", abbr: "瓶", english: "Aquarius" },
  { order: 12, name: "双鱼", abbr: "鱼", english: "Pisces" },
] as const;

export type ZodiacSignName = typeof ZODIAC_SIGNS[number]["name"];

export type FlameReactionId =
  | "fusion"
  | "resonance"
  | "evaporation"
  | "ignition"
  | "scorch"
  | "purification";

export interface FlameColorRamp {
  core: string;
  body: string;
  edge: string;
  glow: string;
}

export interface FlameMotionRecipe {
  speed: number;
  turbulence: number;
  wind: number;
  scale: number;
  intensity: number;
}

export type ShaderMotionMap = Record<string, FlameMotionRecipe>;

export interface FlamePalette {
  id: string;
  name: string;
  role: FlamePaletteRole;
  zodiacSign?: ZodiacSignName;
  zodiacAbbr?: string;
  zodiacOrder?: number;
  inner: string;
  outer: string;
  colors: FlameColorRamp;
  motion: FlameMotionRecipe;
  shaderMotion?: ShaderMotionMap;
  meaning: string;
  designNotes: string;
}

export interface FlameState {
  id: FlameStateId;
  name: string;
  scoreRange: string;
  productMeaning: string;
  visualGoal: string;
  parameters: FlameMotionRecipe;
  shaderParameters?: ShaderMotionMap;
  modifier: {
    speed: string;
    turbulence: string;
    wind: string;
    scale: string;
    intensity: string;
  };
}

export interface FlameReaction {
  id: FlameReactionId;
  name: string;
  resultName: string;
  productMeaning: string;
  inputHint: string;
  scoreRange: string;
  colors: FlameColorRamp;
  shaderParams: FlameParameters;
  reactionVisual: {
    blendMode: "merge" | "pulse" | "steam" | "flare" | "scar" | "cleanse";
    centerMist: number;
    pulseSync: number;
    separation: number;
    heatConflict: number;
  };
  interpretation: {
    attraction: string;
    conflict: string;
    advice: string;
  };
}

export interface FlameDesignSystem {
  version: number;
  updatedAt: string;
  palettes: FlamePalette[];
  states: FlameState[];
  reactions: FlameReaction[];
}

export const SHADER_ADAPTATION_IDS = [
  "natal_red_gold",
  "procedural_candle_flame",
  "volumetric_core_column",
  "emberlight_single_pass",
] as const;

const clampMotion = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const roundMotion = (value: number) => Number(value.toFixed(2));
const motionRecipe = (
  speed: number,
  turbulence: number,
  wind: number,
  scale: number,
  intensity: number,
): FlameMotionRecipe => ({
  speed: roundMotion(speed),
  turbulence: roundMotion(turbulence),
  wind: roundMotion(wind),
  scale: roundMotion(scale),
  intensity: roundMotion(intensity),
});

export const adaptMotionToShader = (motion: FlameMotionRecipe, shaderId: string): FlameMotionRecipe => {
  switch (shaderId) {
    case "procedural_candle_flame":
      return motionRecipe(
        clampMotion(0.18 + motion.speed * 0.26, 0.18, 0.82),
        clampMotion(0.24 + motion.turbulence * 0.3, 0.22, 0.76),
        clampMotion(motion.wind * 0.28, -0.35, 0.35),
        clampMotion(0.9 + (motion.scale - 1) * 0.45, 0.72, 1.22),
        clampMotion(0.82 + (motion.intensity - 1) * 0.38, 0.55, 1.2),
      );
    case "volumetric_core_column":
      return motionRecipe(
        clampMotion(0.42 + motion.speed * 0.28, 0.32, 1.18),
        clampMotion(0.34 + motion.turbulence * 0.36, 0.28, 1.08),
        clampMotion(motion.wind * 0.35, -0.45, 0.45),
        clampMotion(0.94 + (motion.scale - 1) * 0.55, 0.72, 1.35),
        clampMotion(0.88 + (motion.intensity - 1) * 0.42, 0.62, 1.45),
      );
    case "emberlight_single_pass":
      return motionRecipe(
        clampMotion(0.36 + motion.speed * 0.42, 0.28, 1.55),
        clampMotion(0.42 + motion.turbulence * 0.36, 0.32, 1.22),
        clampMotion(motion.wind * 0.42, -0.55, 0.55),
        clampMotion(0.82 + (motion.scale - 1) * 0.46, 0.62, 1.22),
        clampMotion(1.04 + (motion.intensity - 1) * 0.56, 0.72, 1.72),
      );
    case "natal_red_gold":
    default:
      return motionRecipe(motion.speed, motion.turbulence, motion.wind, motion.scale, motion.intensity);
  }
};

export const makeShaderMotionMap = (
  motion: FlameMotionRecipe,
  sourceShaderId = "natal_red_gold",
): ShaderMotionMap => ({
  ...Object.fromEntries(SHADER_ADAPTATION_IDS.map((shaderId) => [shaderId, adaptMotionToShader(motion, shaderId)])),
  [sourceShaderId]: motionRecipe(motion.speed, motion.turbulence, motion.wind, motion.scale, motion.intensity),
});

const motionForShader = (
  baseMotion: FlameMotionRecipe,
  shaderMotion: ShaderMotionMap | undefined,
  shaderId = "natal_red_gold",
) => shaderMotion?.[shaderId] || adaptMotionToShader(baseMotion, shaderId);

const withPaletteShaderMotionDefaults = (palette: FlamePalette): FlamePalette => ({
  ...palette,
  shaderMotion: {
    ...makeShaderMotionMap(palette.motion),
    ...(palette.shaderMotion || {}),
  },
});

const withStateShaderMotionDefaults = (state: FlameState): FlameState => ({
  ...state,
  shaderParameters: {
    ...makeShaderMotionMap(state.parameters),
    ...(state.shaderParameters || {}),
  },
});

export interface FlameModule {
  id: FlamePreset["category"];
  name: string;
  headline: string;
  job: string;
  presetHint: string;
}

export const FLAME_MODULES: FlameModule[] = [
  {
    id: "natal",
    name: "本命焰色",
    headline: "你天生如何燃烧",
    job: "长期人格底色、生命驱动力、表达方式",
    presetHint: "用于个人页、出生星盘、本命焰色展示。",
  },
  {
    id: "transit",
    name: "每日焰色",
    headline: "今天你的火焰如何变化",
    job: "今日状态、今日预测、建议与避免",
    presetHint: "用于明燃、暗燃、偏色、共振、灼烧、熄弱等日状态。",
  },
  {
    id: "synastry",
    name: "焰色反应",
    headline: "两团火焰相遇会发生什么",
    job: "合盘分数、吸引机制、冲突温度、长期共燃建议",
    presetHint: "用于融合、共振、蒸发、点燃、灼伤、净化等关系反应。",
  },
  {
    id: "fantasy",
    name: "视觉探索",
    headline: "保留给设计试验的特殊火焰",
    job: "不直接进入产品口径，但可沉淀新 shader 形态",
    presetHint: "用于探索极端色彩、特殊材质和非标准火焰。",
  },
];

const BASE_FLAME_STATES: FlameState[] = [
  {
    id: "bright",
    name: "明燃",
    scoreRange: "82-100",
    productMeaning: "能量充足、外放、适合行动与表达。",
    visualGoal: "火焰明亮、上升感强，核心颜色清晰。",
    parameters: { speed: 1.35, turbulence: 0.7, wind: 0, scale: 1.12, intensity: 1.35 },
    modifier: { speed: "+20%", turbulence: "+10%", wind: "0%", scale: "+8%", intensity: "+30%" },
  },
  {
    id: "dim",
    name: "暗燃",
    scoreRange: "62-81",
    productMeaning: "能量内收，适合观察、复盘、慢热推进。",
    visualGoal: "火焰保持形体但亮度压低，像在暗处稳定燃烧。",
    parameters: { speed: 0.65, turbulence: 0.42, wind: 0, scale: 0.95, intensity: 0.82 },
    modifier: { speed: "-35%", turbulence: "-25%", wind: "0%", scale: "-5%", intensity: "-25%" },
  },
  {
    id: "shifted",
    name: "偏色",
    scoreRange: "45-61",
    productMeaning: "今日行运让本命焰色产生可见偏移。",
    visualGoal: "火焰向一侧倾斜，外焰更活跃，颜色有漂移感。",
    parameters: { speed: 0.95, turbulence: 0.86, wind: 0.46, scale: 1.04, intensity: 1 },
    modifier: { speed: "-5%", turbulence: "+35%", wind: "+45%", scale: "+4%", intensity: "0%" },
  },
  {
    id: "resonant",
    name: "共振",
    scoreRange: "76-94",
    productMeaning: "内外节奏同步，适合关系连接和灵感表达。",
    visualGoal: "湍流增强但不失控，火焰呈现脉冲和双层波动。",
    parameters: { speed: 1.18, turbulence: 1.12, wind: 0.12, scale: 1.18, intensity: 1.24 },
    modifier: { speed: "+15%", turbulence: "+55%", wind: "+12%", scale: "+16%", intensity: "+20%" },
  },
  {
    id: "burning",
    name: "灼烧",
    scoreRange: "18-44",
    productMeaning: "能量过热，容易急躁、拉扯或消耗。",
    visualGoal: "火焰速度快、噪声粗粝、亮度刺眼，有过载感。",
    parameters: { speed: 2.15, turbulence: 1.45, wind: 0.34, scale: 1.28, intensity: 1.64 },
    modifier: { speed: "+70%", turbulence: "+60%", wind: "+35%", scale: "+20%", intensity: "+35%" },
  },
  {
    id: "weak",
    name: "熄弱",
    scoreRange: "0-17",
    productMeaning: "能量不足，适合休整、保护边界、减少消耗。",
    visualGoal: "火焰低矮、慢、暗，像将熄未熄的余焰。",
    parameters: { speed: 0.28, turbulence: 0.22, wind: -0.1, scale: 0.74, intensity: 0.55 },
    modifier: { speed: "-70%", turbulence: "-55%", wind: "-10%", scale: "-25%", intensity: "-45%" },
  },
];

const BASE_FLAME_PALETTES: FlamePalette[] = [
  {
    id: "zodiac_aries_red",
    name: "赤红焰",
    role: "本命焰色",
    zodiacSign: "白羊",
    zodiacAbbr: "羊",
    zodiacOrder: 1,
    inner: "#FF4D4D",
    outer: "#FF8C42",
    colors: { core: "#FF4D4D", body: "#FF6B3A", edge: "#FF8C42", glow: "#FFB347" },
    motion: { speed: 1.55, turbulence: 1, wind: 0.18, scale: 1.14, intensity: 1.35 },
    meaning: "白羊的行动焰色，直接、炽烈，靠可见进展被点燃。",
    designNotes: "参考原型白羊=赤红焰。火舌要短促有冲锋感，避免变成稳定橙火。",
  },
  {
    id: "zodiac_taurus_gold",
    name: "金阳焰",
    role: "本命焰色",
    zodiacSign: "金牛",
    zodiacAbbr: "牛",
    zodiacOrder: 2,
    inner: "#FFB347",
    outer: "#8B5E2F",
    colors: { core: "#FFB347", body: "#D99A45", edge: "#8B5E2F", glow: "#FFE1A3" },
    motion: { speed: 0.72, turbulence: 0.48, wind: 0, scale: 1.08, intensity: 1.05 },
    meaning: "金牛的金阳焰更厚重、慢热，像持续供暖的生命火源。",
    designNotes: "参考原型金牛=金阳焰。与狮子同名但不同行为：金牛更低、更稳、更有物质感。",
  },
  {
    id: "zodiac_gemini_yellow",
    name: "荧黄焰",
    role: "本命焰色",
    zodiacSign: "双子",
    zodiacAbbr: "双",
    zodiacOrder: 3,
    inner: "#E8D44D",
    outer: "#F0E060",
    colors: { core: "#E8D44D", body: "#F6ED78", edge: "#F0E060", glow: "#FFF6A8" },
    motion: { speed: 1.42, turbulence: 1.12, wind: 0.28, scale: 1, intensity: 1.16 },
    meaning: "双子的思维火花，快速、跳跃、带有轻微闪烁的交流感。",
    designNotes: "参考原型双子=荧黄焰。与处女同名但更轻、更散、更像信号跳动。",
  },
  {
    id: "zodiac_cancer_moon",
    name: "月白焰",
    role: "本命焰色",
    zodiacSign: "巨蟹",
    zodiacAbbr: "蟹",
    zodiacOrder: 4,
    inner: "#C8D0DC",
    outer: "#A8B4C4",
    colors: { core: "#C8D0DC", body: "#DDE7F2", edge: "#A8B4C4", glow: "#F3F7FF" },
    motion: { speed: 0.62, turbulence: 0.58, wind: -0.08, scale: 1.02, intensity: 0.95 },
    meaning: "巨蟹的内在温度，独处时最清晰，需要被温柔承接。",
    designNotes: "参考原型巨蟹=月白焰。保持冷白柔光，不要做成冰蓝或金属白。",
  },
  {
    id: "zodiac_leo_gold",
    name: "金阳焰",
    role: "本命焰色",
    zodiacSign: "狮子",
    zodiacAbbr: "狮",
    zodiacOrder: 5,
    inner: "#FFD166",
    outer: "#FF8C42",
    colors: { core: "#FFD166", body: "#FFB347", edge: "#FF8C42", glow: "#FFF0B8" },
    motion: { speed: 1.18, turbulence: 0.76, wind: 0.06, scale: 1.18, intensity: 1.42 },
    meaning: "狮子的金阳焰需要创造、表达与被回应，承担主角位置时最亮。",
    designNotes: "参考原型狮子=金阳焰。与金牛同名但更高、更亮、更有舞台中心感。",
  },
  {
    id: "zodiac_virgo_yellow",
    name: "荧黄焰",
    role: "本命焰色",
    zodiacSign: "处女",
    zodiacAbbr: "处",
    zodiacOrder: 6,
    inner: "#E8D44D",
    outer: "#9AA45A",
    colors: { core: "#E8D44D", body: "#D8D86A", edge: "#9AA45A", glow: "#F4F0A0" },
    motion: { speed: 0.86, turbulence: 0.52, wind: 0.02, scale: 0.96, intensity: 1 },
    meaning: "处女的荧黄焰代表细致、校准与秩序，想法写下来后会更稳定。",
    designNotes: "参考原型处女=荧黄焰。与双子同名但更收束、更精准，噪声不要太散。",
  },
  {
    id: "zodiac_libra_rose",
    name: "玫瑰焰",
    role: "本命焰色",
    zodiacSign: "天秤",
    zodiacAbbr: "秤",
    zodiacOrder: 7,
    inner: "#E87DA0",
    outer: "#F5A8C0",
    colors: { core: "#E87DA0", body: "#F5A8C0", edge: "#C86B95", glow: "#FFD8E7" },
    motion: { speed: 0.96, turbulence: 0.66, wind: 0.08, scale: 1.06, intensity: 1.08 },
    meaning: "天秤的靠近方式，柔软但挑剔，追求对称、真诚与美感。",
    designNotes: "参考原型天秤=玫瑰焰。边缘要轻盈有呼吸感，避免甜腻粉色块。",
  },
  {
    id: "zodiac_scorpio_purple",
    name: "深紫焰",
    role: "本命焰色",
    zodiacSign: "天蝎",
    zodiacAbbr: "蝎",
    zodiacOrder: 8,
    inner: "#9B6FD4",
    outer: "#B894E8",
    colors: { core: "#9B6FD4", body: "#5F2E8F", edge: "#B894E8", glow: "#D9B8FF" },
    motion: { speed: 0.88, turbulence: 0.94, wind: -0.04, scale: 1.08, intensity: 1.12 },
    meaning: "天蝎的暗处燃烧，指向重生、转化和深层情绪张力。",
    designNotes: "参考原型天蝎=深紫焰。需要暗处有热，不要做成普通紫色霓虹。",
  },
  {
    id: "zodiac_sagittarius_indigo",
    name: "靛蓝焰",
    role: "本命焰色",
    zodiacSign: "射手",
    zodiacAbbr: "射",
    zodiacOrder: 9,
    inner: "#4A6FA5",
    outer: "#6B8FC4",
    colors: { core: "#4A6FA5", body: "#5B7CC4", edge: "#6B8FC4", glow: "#A7C0FF" },
    motion: { speed: 1.26, turbulence: 0.82, wind: 0.22, scale: 1.12, intensity: 1.08 },
    meaning: "射手的远方之焰，因信念、学习和跨出舒适区而变宽。",
    designNotes: "参考原型射手=靛蓝焰。火形可以更开阔，表现向外探索而不是冷静收缩。",
  },
  {
    id: "zodiac_capricorn_graphite",
    name: "石墨焰",
    role: "本命焰色",
    zodiacSign: "摩羯",
    zodiacAbbr: "摩",
    zodiacOrder: 10,
    inner: "#8A8A8A",
    outer: "#AAAAAA",
    colors: { core: "#8A8A8A", body: "#4D4D4D", edge: "#AAAAAA", glow: "#D8D8D8" },
    motion: { speed: 0.58, turbulence: 0.4, wind: 0, scale: 0.98, intensity: 0.88 },
    meaning: "摩羯的石墨焰由责任、边界和时间压出，不刺眼但站得住。",
    designNotes: "参考原型摩羯=石墨焰。控制亮度和速度，重点是压缩后的稳定热量。",
  },
  {
    id: "zodiac_aquarius_electric",
    name: "电蓝焰",
    role: "本命焰色",
    zodiacSign: "水瓶",
    zodiacAbbr: "瓶",
    zodiacOrder: 11,
    inner: "#00C8FF",
    outer: "#00E5D4",
    colors: { core: "#00C8FF", body: "#38E6FF", edge: "#00E5D4", glow: "#C8F8FF" },
    motion: { speed: 1.62, turbulence: 1.18, wind: 0.18, scale: 1.04, intensity: 1.24 },
    meaning: "水瓶的突变之焰，独立、清亮、不可预测，需要空间而非被固定理解。",
    designNotes: "参考原型水瓶=电蓝焰。允许高频跳动，但要保持火焰而不是科技光效。",
  },
  {
    id: "zodiac_pisces_sea",
    name: "海雾焰",
    role: "本命焰色",
    zodiacSign: "双鱼",
    zodiacAbbr: "鱼",
    zodiacOrder: 12,
    inner: "#6B9DB8",
    outer: "#7EB8D4",
    colors: { core: "#6B9DB8", body: "#7EB8D4", edge: "#BFEAF2", glow: "#D9F7FF" },
    motion: { speed: 0.7, turbulence: 0.86, wind: -0.12, scale: 1.1, intensity: 0.98 },
    meaning: "双鱼的海雾焰会溶解边界，连接艺术、共情、梦境与灵感。",
    designNotes: "参考原型双鱼=海雾焰。边缘要雾化和漂移，避免变成普通蓝火或水波。",
  },
];

export const FLAME_REACTIONS: FlameReaction[] = [
  {
    id: "fusion",
    name: "融合",
    resultName: "温火融合",
    productMeaning: "两团火焰边界变软，形成稳定、可持续的共同火势。",
    inputHint: "土土、水土、长期关系",
    scoreRange: "78-90",
    colors: { core: "#ffd78a", body: "#d98a4a", edge: "#7a4b2d", glow: "#ffe1a8" },
    shaderParams: { speed: 0.9, turbulence: 0.65, wind: 0, scale: 1.12, intensity: 1.1, colorInner: "#ffd78a", colorOuter: "#7a4b2d" },
    reactionVisual: { blendMode: "merge", centerMist: 0.2, pulseSync: 0.55, separation: 0.1, heatConflict: 0.15 },
    interpretation: {
      attraction: "彼此的节奏能慢慢贴合，安全感会在重复相处中累积。",
      conflict: "过度稳定时容易失去新鲜刺激。",
      advice: "保留共同节律，也定期创造小变化。",
    },
  },
  {
    id: "resonance",
    name: "共振",
    resultName: "双焰共振",
    productMeaning: "两团火仍保持各自形体，但亮度和脉冲开始同步。",
    inputHint: "风水、风土、灵感连接",
    scoreRange: "70-86",
    colors: { core: "#d8f7ff", body: "#8d80ff", edge: "#40e0d0", glow: "#f0e7ff" },
    shaderParams: { speed: 1.25, turbulence: 1.15, wind: 0.14, scale: 1.18, intensity: 1.25, colorInner: "#d8f7ff", colorOuter: "#40e0d0" },
    reactionVisual: { blendMode: "pulse", centerMist: 0.35, pulseSync: 0.9, separation: 0.35, heatConflict: 0.25 },
    interpretation: {
      attraction: "思想、情绪或表达节奏互相放大。",
      conflict: "同步感强，但现实落地可能不够稳定。",
      advice: "把灵感转成可执行的小约定。",
    },
  },
  {
    id: "evaporation",
    name: "蒸发",
    resultName: "蒸汽共振",
    productMeaning: "火与水相遇，中间生成粉青蒸汽和高频电荷。",
    inputHint: "火水、强吸引与强张力",
    scoreRange: "82-92",
    colors: { core: "#e066ff", body: "#85d9ff", edge: "#00e5ee", glow: "#f4c2ff" },
    shaderParams: { speed: 1.45, turbulence: 0.95, wind: 0.22, scale: 1.16, intensity: 1.25, colorInner: "#e066ff", colorOuter: "#00e5ee" },
    reactionVisual: { blendMode: "steam", centerMist: 0.85, pulseSync: 0.65, separation: 0.28, heatConflict: 0.5 },
    interpretation: {
      attraction: "一个人负责点燃行动，一个人负责冷却情绪。",
      conflict: "节奏不一致时容易形成追逐与退缩。",
      advice: "先安抚情绪，再推动决策。",
    },
  },
  {
    id: "ignition",
    name: "点燃",
    resultName: "瞬间爆燃",
    productMeaning: "一团火显著放大另一团火，出现快速升温和耀斑。",
    inputHint: "火火、风火、快速升温",
    scoreRange: "88-96",
    colors: { core: "#ffffff", body: "#ff9900", edge: "#ff1493", glow: "#fff0b8" },
    shaderParams: { speed: 1.9, turbulence: 1.35, wind: 0.36, scale: 1.25, intensity: 1.55, colorInner: "#ffffff", colorOuter: "#ff1493" },
    reactionVisual: { blendMode: "flare", centerMist: 0.1, pulseSync: 0.78, separation: 0.18, heatConflict: 0.7 },
    interpretation: {
      attraction: "热情被快速回应，关系容易迅速进入高亮状态。",
      conflict: "双方都想主导时会互相灼伤。",
      advice: "设置冷却时间，不把一时胜负带进长期关系。",
    },
  },
  {
    id: "scorch",
    name: "灼伤",
    resultName: "地幔岩浆",
    productMeaning: "热量被压住后转入暗处，边缘出现焦痕和过载感。",
    inputHint: "土火、压抑的冲突",
    scoreRange: "40-72",
    colors: { core: "#ff3300", body: "#8a2a10", edge: "#3d1000", glow: "#ff7a1a" },
    shaderParams: { speed: 2.05, turbulence: 1.5, wind: 0.45, scale: 1.3, intensity: 1.65, colorInner: "#ff3300", colorOuter: "#3d1000" },
    reactionVisual: { blendMode: "scar", centerMist: 0.18, pulseSync: 0.25, separation: 0.5, heatConflict: 0.92 },
    interpretation: {
      attraction: "冲动与承托互相锁定，能把热量变成建设。",
      conflict: "急躁遇到固执时，温度会在沉默里升高。",
      advice: "冲突出现时尽快命名需求。",
    },
  },
  {
    id: "purification",
    name: "净化",
    resultName: "沃土之泉",
    productMeaning: "火焰颜色变浅、边界变干净，关系进入修复与滋养状态。",
    inputHint: "水土、修复关系",
    scoreRange: "80-94",
    colors: { core: "#b8ff6a", body: "#65d889", edge: "#1fa37a", glow: "#d7ffb0" },
    shaderParams: { speed: 0.75, turbulence: 0.55, wind: -0.08, scale: 1.05, intensity: 1, colorInner: "#b8ff6a", colorOuter: "#1fa37a" },
    reactionVisual: { blendMode: "cleanse", centerMist: 0.35, pulseSync: 0.45, separation: 0.16, heatConflict: 0.12 },
    interpretation: {
      attraction: "情绪滋养和现实承托互相修复。",
      conflict: "敏感与迟缓之间需要更多表达。",
      advice: "把照顾具体化，把感受说清楚。",
    },
  },
];

export const FLAME_STATES: FlameState[] = BASE_FLAME_STATES.map(withStateShaderMotionDefaults);
export const FLAME_PALETTES: FlamePalette[] = BASE_FLAME_PALETTES.map(withPaletteShaderMotionDefaults);

export const DEFAULT_FLAME_DESIGN_SYSTEM: FlameDesignSystem = {
  version: 2,
  updatedAt: "2026-07-03T00:00:00.000Z",
  palettes: FLAME_PALETTES,
  states: FLAME_STATES,
  reactions: FLAME_REACTIONS,
};

export const applyFlameState = (
  params: FlameParameters,
  state: FlameState,
  shaderId = "natal_red_gold",
): FlameParameters => ({
  ...params,
  ...motionForShader(state.parameters, state.shaderParameters, shaderId),
});

export const applyFlamePalette = (
  params: FlameParameters,
  palette: FlamePalette,
  shaderId = "natal_red_gold",
): FlameParameters => ({
  ...params,
  ...motionForShader(palette.motion, palette.shaderMotion, shaderId),
  colorInner: palette.colors.core,
  colorOuter: palette.colors.edge,
});

export const applyFlameReaction = (reaction: FlameReaction): FlameParameters => ({
  ...reaction.shaderParams,
  colorInner: reaction.colors.core,
  colorOuter: reaction.colors.edge,
});

export const updatePaletteFromParams = (
  palette: FlamePalette,
  params: FlameParameters,
  shaderId = "natal_red_gold",
): FlamePalette => ({
  ...palette,
  inner: params.colorInner,
  outer: params.colorOuter,
  colors: {
    ...palette.colors,
    core: params.colorInner,
    edge: params.colorOuter,
  },
  motion: shaderId === "natal_red_gold" ? {
    speed: params.speed,
    turbulence: params.turbulence,
    wind: params.wind,
    scale: params.scale,
    intensity: params.intensity,
  } : palette.motion,
  shaderMotion: {
    ...makeShaderMotionMap(palette.motion),
    ...(palette.shaderMotion || {}),
    [shaderId]: {
      speed: params.speed,
      turbulence: params.turbulence,
      wind: params.wind,
      scale: params.scale,
      intensity: params.intensity,
    },
  },
});

export const updateStateFromParams = (
  state: FlameState,
  params: FlameParameters,
  shaderId = "natal_red_gold",
): FlameState => ({
  ...state,
  parameters: shaderId === "natal_red_gold" ? {
    speed: params.speed,
    turbulence: params.turbulence,
    wind: params.wind,
    scale: params.scale,
    intensity: params.intensity,
  } : state.parameters,
  shaderParameters: {
    ...makeShaderMotionMap(state.parameters),
    ...(state.shaderParameters || {}),
    [shaderId]: {
      speed: params.speed,
      turbulence: params.turbulence,
      wind: params.wind,
      scale: params.scale,
      intensity: params.intensity,
    },
  },
});

export const updateReactionFromParams = (
  reaction: FlameReaction,
  params: FlameParameters,
): FlameReaction => ({
  ...reaction,
  colors: {
    ...reaction.colors,
    core: params.colorInner,
    edge: params.colorOuter,
  },
  shaderParams: params,
});
