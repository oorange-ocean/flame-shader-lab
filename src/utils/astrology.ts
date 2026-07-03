import { FLAME_PALETTES } from "../flameSystem";

export interface AstroResult {
  zodiac: string;
  element: "fire" | "earth" | "air" | "water";
  flameName: string;
  flameDesc: string;
  innerColor: string;
  outerColor: string;
  speed: number;
  turbulence: number;
  intensity: number;
  keywords: string[];
  explanation: string;
}

const ZODIAC_ELEMENTS = {
  Aries: "fire", Leo: "fire", Sagittarius: "fire",
  Taurus: "earth", Virgo: "earth", Capricorn: "earth",
  Gemini: "air", Libra: "air", Aquarius: "air",
  Cancer: "water", Scorpio: "water", Pisces: "water",
} as const;

const ZODIAC_NAMES_ZH: Record<string, string> = {
  Aries: "白羊",
  Taurus: "金牛",
  Gemini: "双子",
  Cancer: "巨蟹",
  Leo: "狮子",
  Virgo: "处女",
  Libra: "天秤",
  Scorpio: "天蝎",
  Sagittarius: "射手",
  Capricorn: "摩羯",
  Aquarius: "水瓶",
  Pisces: "双鱼",
};

const ELEMENT_LABELS = {
  fire: "火象",
  earth: "土象",
  air: "风象",
  water: "水象",
} as const;

export const getZodiacAndElement = (dateStr: string): { zodiac: string; element: "fire" | "earth" | "air" | "water" } => {
  if (!dateStr) return { zodiac: "Aries", element: "fire" };
  const d = new Date(dateStr);
  const m = d.getMonth() + 1;
  const day = d.getDate();

  let zodiac = "Aries";
  if ((m === 3 && day >= 21) || (m === 4 && day <= 19)) zodiac = "Aries";
  else if ((m === 4 && day >= 20) || (m === 5 && day <= 20)) zodiac = "Taurus";
  else if ((m === 5 && day >= 21) || (m === 6 && day <= 21)) zodiac = "Gemini";
  else if ((m === 6 && day >= 22) || (m === 7 && day <= 22)) zodiac = "Cancer";
  else if ((m === 7 && day >= 23) || (m === 8 && day <= 22)) zodiac = "Leo";
  else if ((m === 8 && day >= 23) || (m === 9 && day <= 22)) zodiac = "Virgo";
  else if ((m === 9 && day >= 23) || (m === 10 && day <= 23)) zodiac = "Libra";
  else if ((m === 10 && day >= 24) || (m === 11 && day <= 22)) zodiac = "Scorpio";
  else if ((m === 11 && day >= 23) || (m === 12 && day <= 21)) zodiac = "Sagittarius";
  else if ((m === 12 && day >= 22) || (m === 1 && day <= 19)) zodiac = "Capricorn";
  else if ((m === 1 && day >= 20) || (m === 2 && day <= 18)) zodiac = "Aquarius";
  else zodiac = "Pisces";

  const element = ZODIAC_ELEMENTS[zodiac as keyof typeof ZODIAC_ELEMENTS] || "fire";
  return { zodiac, element };
};

export const calculateBirthFlame = (name: string, dateStr: string, timeStr: string): AstroResult => {
  const { zodiac, element } = getZodiacAndElement(dateStr);
  const zodiacName = ZODIAC_NAMES_ZH[zodiac] || "白羊";
  const palette = FLAME_PALETTES.find((item) => item.zodiacSign === zodiacName) || FLAME_PALETTES[0];
  const birthMoment = [dateStr, timeStr].filter(Boolean).join(" ");

  return {
    zodiac,
    element,
    flameName: `${palette.name} · ${zodiacName}`,
    flameDesc: palette.meaning,
    innerColor: palette.colors.core,
    outerColor: palette.colors.edge,
    speed: palette.motion.speed,
    turbulence: palette.motion.turbulence,
    intensity: palette.motion.intensity,
    keywords: [zodiacName, palette.name, ELEMENT_LABELS[element]],
    explanation: `${name || "你"}的本命焰色取自${zodiacName}槽位。${birthMoment ? `出生时刻 ${birthMoment} 会用于确定这团本命焰的状态细节；` : ""}${palette.meaning}${palette.designNotes}`,
  };
};

export interface ReactionResult {
  title: string;
  score: number;
  intensity: "融合" | "共振" | "蒸发" | "点燃" | "灼伤" | "净化";
  innerColor: string;
  outerColor: string;
  userFlame: FlameProfile;
  partnerFlame: FlameProfile;
  description: string;
  attraction: string;
  conflict: string;
  advice: string;
}

export interface FlameProfile {
  element: "fire" | "earth" | "air" | "water";
  flameName: string;
  detail: string;
  innerColor: string;
  outerColor: string;
}

const ELEMENT_FLAME_PROFILES: Record<string, FlameProfile> = {
  fire: {
    element: "fire",
    flameName: "赤金焰",
    detail: "火象本命焰色",
    innerColor: "#ffe600",
    outerColor: "#ff3300",
  },
  water: {
    element: "water",
    flameName: "雾蓝冷焰",
    detail: "水象本命焰色",
    innerColor: "#8ffbff",
    outerColor: "#2e0854",
  },
  air: {
    element: "air",
    flameName: "极光紫焰",
    detail: "风象本命焰色",
    innerColor: "#e666ff",
    outerColor: "#14ffff",
  },
  earth: {
    element: "earth",
    flameName: "熔岩琥珀",
    detail: "土象本命焰色",
    innerColor: "#ffaa00",
    outerColor: "#8b4513",
  },
};

export const getElementFlameProfile = (element: string): FlameProfile => {
  return ELEMENT_FLAME_PROFILES[element] || ELEMENT_FLAME_PROFILES.fire;
};

export const calculateReaction = (el1: string, el2: string): ReactionResult => {
  const userFlame = getElementFlameProfile(el1);
  const partnerFlame = getElementFlameProfile(el2);

  // fire + water
  if ((el1 === "fire" && el2 === "water") || (el1 === "water" && el2 === "fire")) {
    return {
      title: "蒸汽共振 (Steam Resonance)",
      score: 88,
      intensity: "蒸发",
      innerColor: "#e066ff",
      outerColor: "#00e5ee",
      userFlame,
      partnerFlame,
      description: "当绝对的力量遇到深邃的直觉，你们激荡出大片缥缈的粉紫色蒸汽，交界处电荷共鸣。这是一次充满张力、令人欲罢不能的强烈吸引。",
      attraction: "一个人负责点燃行动，一个人负责冷却情绪，彼此会被对方缺少的温度吸引。",
      conflict: "节奏不一致时，火会觉得水太慢，水会觉得火太急，容易形成追逐与退缩。",
      advice: "把情绪冷却和行动推进分成两个阶段处理，先安抚，再决策。",
    };
  }
  // fire + fire
  if (el1 === "fire" && el2 === "fire") {
    return {
      title: "太阳耀斑 (Solar Flare / 瞬间爆燃)",
      score: 95,
      intensity: "点燃",
      innerColor: "#ffffff",
      outerColor: "#ff1493",
      userFlame,
      partnerFlame,
      description: "两团太阳般狂热的火焰猛烈相撞，瞬间产生毁灭性的电磁能量。这是一种极度耀眼、充满戏剧性与开创性的白热化关系。",
      attraction: "你们都能直接回应彼此的热情，关系很容易快速升温。",
      conflict: "双方都想主导火势，争执时容易从表达变成互相灼伤。",
      advice: "为高强度互动设置冷却时间，避免把一时胜负感带进长期关系。",
    };
  }
  // air + fire
  if ((el1 === "air" && el2 === "fire") || (el1 === "fire" && el2 === "air")) {
    return {
      title: "燎原之风 (Wildfire Breath)",
      score: 92,
      intensity: "点燃",
      innerColor: "#ff9900",
      outerColor: "#39ff14",
      userFlame,
      partnerFlame,
      description: "风助火势，风象的智慧火花瞬间卷入火象的熊熊烈焰，形成直冲云霄的卷风火龙卷。思想与行动在此刻完美咬合，极具表现力。",
      attraction: "风提供想法和空间，火提供行动和推进，灵感很容易被马上点燃。",
      conflict: "风可能停留在变化和讨论里，火则希望立刻落地，容易出现承诺落差。",
      advice: "把灵感拆成很小的行动约定，保持速度，也保留自由度。",
    };
  }
  // water + air
  if ((el1 === "water" && el2 === "air") || (el1 === "air" && el2 === "water")) {
    return {
      title: "幽浮霓虹 (Nebula Wisp)",
      score: 75,
      intensity: "共振",
      innerColor: "#00ffff",
      outerColor: "#8b008b",
      userFlame,
      partnerFlame,
      description: "湿润的水雾与灵动的风在虚空相遇，凝结成一团散发荧光、变幻莫测的精灵之焰。你们之间充满神交和天马行空的哲学讨论。",
      attraction: "情绪直觉与思想流动互相放大，容易产生灵魂默契和深夜长谈。",
      conflict: "过度停留在感受和想象里，现实安排容易被拖延。",
      advice: "保留精神交流，同时固定一些现实中的共同节律。",
    };
  }
  // earth + earth
  if (el1 === "earth" && el2 === "earth") {
    return {
      title: "磐石晶簇 (Amber Crystalline)",
      score: 85,
      intensity: "融合",
      innerColor: "#ffd700",
      outerColor: "#5c3317",
      userFlame,
      partnerFlame,
      description: "两颗厚重安稳的灵魂。火焰像古老的琥珀或熔岩晶簇，以几乎看不出移动的极慢速度在漫长岁月中稳定燃烧，极具安全感。",
      attraction: "你们都能提供可靠感，关系像慢慢叠加的热量，越久越稳。",
      conflict: "稳定也可能变成惯性，冲突容易沉默堆积。",
      advice: "定期制造小变化和明确表达，不要让安全感变成停滞。",
    };
  }
  // earth + water
  if ((el1 === "earth" && el2 === "water") || (el1 === "water" && el2 === "earth")) {
    return {
      title: "沃土之泉 (Rich Oasis)",
      score: 90,
      intensity: "净化",
      innerColor: "#32cd32",
      outerColor: "#228b22",
      userFlame,
      partnerFlame,
      description: "水流滋润了干涸的土壤，在熔岩大地开垦出绿色的丰饶绿洲。这是一股极具滋养力的暖意火焰，代表长期温火守护，平静而极其治愈。",
      attraction: "一方给予情绪滋养，另一方给予现实承托，容易形成修复性的安全关系。",
      conflict: "水的敏感可能碰上土的迟缓，细微情绪不说出口就会淤积。",
      advice: "把照顾具体化，把感受说清楚，关系会越养越丰盈。",
    };
  }
  // earth + fire
  if ((el1 === "earth" && el2 === "fire") || (el1 === "fire" && el2 === "earth")) {
    return {
      title: "地幔岩浆 (Mantle Lava)",
      score: 80,
      intensity: "灼伤",
      innerColor: "#ff3300",
      outerColor: "#3d1000",
      userFlame,
      partnerFlame,
      description: "烈火深入地壳，将磐石融化为暗流涌动的地下熔岩。外表平静如常，内心岩浆翻滚，极具深度爆发力，情感和责任感相互锁定。",
      attraction: "火让土动起来，土让火有落点，彼此能把冲动变成建设。",
      conflict: "火的急躁容易撞上土的固执，热量被压住后会变成地下岩浆。",
      advice: "冲突出现时尽快命名需求，不要让沉默把温度推高。",
    };
  }
  // air + earth
  return {
    title: "飞尘流霞 (Dusty Sunset Glow)",
    score: 70,
    intensity: "共振",
    innerColor: "#ffd700",
    outerColor: "#708090",
    userFlame,
    partnerFlame,
    description: "风拂过广袤的荒漠，卷起一层金色的飞沙，在夕阳的照射下，火焰呈现出一层深灰黄色的柔和烟霞，充满哲思与冷寂感。",
    attraction: "一个带来结构，一个带来视角，彼此能打开对方不常使用的生命逻辑。",
    conflict: "现实执行和抽象思考容易互相嫌慢或嫌飘。",
    advice: "先确认目标，再分别给出现实路径和想象空间，让两种节奏都有位置。",
  };
};
