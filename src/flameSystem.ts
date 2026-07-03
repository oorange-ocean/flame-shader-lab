import type { FlamePreset } from "./presets";

export type FlameParameters = FlamePreset["parameters"];

export type FlameStateId =
  | "bright"
  | "dim"
  | "shifted"
  | "resonant"
  | "burning"
  | "weak";

export interface FlameState {
  id: FlameStateId;
  name: string;
  scoreRange: string;
  productMeaning: string;
  visualGoal: string;
  parameters: Pick<FlameParameters, "speed" | "turbulence" | "wind" | "scale" | "intensity">;
}

export interface FlamePalette {
  id: string;
  name: string;
  role: "本命主焰" | "本命副焰" | "今日偏移" | "关系反应";
  inner: string;
  outer: string;
  meaning: string;
}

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
    presetHint: "用于个人页、出生星盘、主焰色展示。",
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

export const FLAME_STATES: FlameState[] = [
  {
    id: "bright",
    name: "明燃",
    scoreRange: "82-100",
    productMeaning: "能量充足、外放、适合行动与表达。",
    visualGoal: "火焰明亮、上升感强，核心颜色清晰。",
    parameters: { speed: 1.35, turbulence: 0.7, wind: 0, scale: 1.12, intensity: 1.35 },
  },
  {
    id: "dim",
    name: "暗燃",
    scoreRange: "62-81",
    productMeaning: "能量内收，适合观察、复盘、慢热推进。",
    visualGoal: "火焰保持形体但亮度压低，像在暗处稳定燃烧。",
    parameters: { speed: 0.65, turbulence: 0.42, wind: 0, scale: 0.95, intensity: 0.82 },
  },
  {
    id: "shifted",
    name: "偏色",
    scoreRange: "45-61",
    productMeaning: "今日行运让本命焰色产生可见偏移。",
    visualGoal: "火焰向一侧倾斜，外焰更活跃，颜色有漂移感。",
    parameters: { speed: 0.95, turbulence: 0.86, wind: 0.46, scale: 1.04, intensity: 1 },
  },
  {
    id: "resonant",
    name: "共振",
    scoreRange: "76-94",
    productMeaning: "内外节奏同步，适合关系连接和灵感表达。",
    visualGoal: "湍流增强但不失控，火焰呈现脉冲和双层波动。",
    parameters: { speed: 1.18, turbulence: 1.12, wind: 0.12, scale: 1.18, intensity: 1.24 },
  },
  {
    id: "burning",
    name: "灼烧",
    scoreRange: "18-44",
    productMeaning: "能量过热，容易急躁、拉扯或消耗。",
    visualGoal: "火焰速度快、噪声粗粝、亮度刺眼，有过载感。",
    parameters: { speed: 2.15, turbulence: 1.45, wind: 0.34, scale: 1.28, intensity: 1.64 },
  },
  {
    id: "weak",
    name: "熄弱",
    scoreRange: "0-17",
    productMeaning: "能量不足，适合休整、保护边界、减少消耗。",
    visualGoal: "火焰低矮、慢、暗，像将熄未熄的余焰。",
    parameters: { speed: 0.28, turbulence: 0.22, wind: -0.1, scale: 0.74, intensity: 0.55 },
  },
];

export const FLAME_PALETTES: FlamePalette[] = [
  {
    id: "red_gold",
    name: "赤金焰",
    role: "本命主焰",
    inner: "#ffe600",
    outer: "#ff3300",
    meaning: "行动力与自我意志强，适合热烈、外放的人格底色。",
  },
  {
    id: "mist_blue",
    name: "雾蓝焰",
    role: "今日偏移",
    inner: "#8ffbff",
    outer: "#3656ff",
    meaning: "情绪柔软、冷静、适合沉淀和倾听。",
  },
  {
    id: "white_gold",
    name: "白金核焰",
    role: "本命副焰",
    inner: "#ffffff",
    outer: "#f0b429",
    meaning: "核心明亮、带净化感，适合高意志与精神性表达。",
  },
  {
    id: "aurora_violet",
    name: "极光紫焰",
    role: "本命副焰",
    inner: "#e666ff",
    outer: "#14ffff",
    meaning: "思想流动快、表达轻盈，适合风象与灵感型人格。",
  },
  {
    id: "lava_amber",
    name: "熔岩琥珀",
    role: "本命主焰",
    inner: "#ffaa00",
    outer: "#8b4513",
    meaning: "稳定、厚重、慢热，适合安全感与秩序感表达。",
  },
  {
    id: "steam_pink_cyan",
    name: "蒸汽粉青",
    role: "关系反应",
    inner: "#e066ff",
    outer: "#00e5ee",
    meaning: "火水相遇后的蒸汽、电荷与吸引张力。",
  },
  {
    id: "purifying_green",
    name: "净化青绿",
    role: "关系反应",
    inner: "#b8ff6a",
    outer: "#1fa37a",
    meaning: "关系中的修复、滋养与长期共燃。",
  },
];

export const applyFlameState = (params: FlameParameters, state: FlameState): FlameParameters => ({
  ...params,
  ...state.parameters,
});

export const applyFlamePalette = (params: FlameParameters, palette: FlamePalette): FlameParameters => ({
  ...params,
  colorInner: palette.inner,
  colorOuter: palette.outer,
});
