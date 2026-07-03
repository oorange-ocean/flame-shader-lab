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

  // Generate dynamic seed based on name length and dates
  const seed = (name.length + dateStr.replace(/-/g, "").split("").reduce((acc, curr) => acc + parseInt(curr || "0"), 0)) % 4;

  if (element === "fire") {
    return {
      zodiac,
      element,
      flameName: "赤金炎 · 狂放炽阳",
      flameDesc: "星盘中流淌着纯粹的火象元素。你的本命之焰是炽热明亮的金色核心，代表极强的开创精神、真诚的自尊与不可磨灭的源动力。",
      innerColor: "#ffe600",
      outerColor: "#ff3300",
      speed: 1.5,
      turbulence: 0.9,
      intensity: 1.3,
      keywords: ["烈性直觉", "纯粹自我", "无限热情"],
      explanation: "火象能量让你犹如一颗行走的微型太阳。你不惧任何阴影，每一次燃烧都是对世界宣告你的主场。你的爱恨均不带杂质，明亮而磊落。",
    };
  } else if (element === "water") {
    return {
      zodiac,
      element,
      flameName: "幽影深海 · 潮汐冷焰",
      flameDesc: "被水象能量包裹的静谧灵魂。你的生命之火是一团在深渊中跳动的冷蓝色霓虹，代表无声的直觉、澎湃的内心波涛与深沉的情绪张力。",
      innerColor: "#00ffff",
      outerColor: "#2e0854",
      speed: 0.6,
      turbulence: 0.7,
      intensity: 0.9,
      keywords: ["神秘灵性", "感知共鸣", "宁静幽寂"],
      explanation: "水象能量赋予你极佳的同理心。你的火焰虽然温度显得温凉，但燃烧极其持久。它在安静处点亮黑暗，是治愈与净化迷途之人的指引之光。",
    };
  } else if (element === "air") {
    return {
      zodiac,
      element,
      flameName: "极光之舞 · 风行幻境",
      flameDesc: "充满灵动风象气质的焰色。你的火焰呈现粉紫交织的极光羽流状，速度极快，形态变幻无常，象征着对真理的追寻与绝对的思想自由。",
      innerColor: "#e666ff",
      outerColor: "#14ffff",
      speed: 1.8,
      turbulence: 1.1,
      intensity: 1.1,
      keywords: ["风行思维", "超脱视角", "极光变幻"],
      explanation: "风象分子在空中相互碰撞，点燃了绚丽多彩的极光波。你的思维极快，不喜欢被固定的教条框死。沟通与交换见解是你让生命保持燃烧的最好燃料。",
    };
  } else {
    // earth
    return {
      zodiac,
      element,
      flameName: "熔岩余晖 · 磐石古金",
      flameDesc: "土象星盘中蕴含的丰饶古金之火。类似温暖的琥珀和火山深处的熔岩，厚重、缓慢而安稳，代表极高的耐心、物质丰饶与笃定的秩序感。",
      innerColor: "#ffaa00",
      outerColor: "#8b4513",
      speed: 0.7,
      turbulence: 0.5,
      intensity: 1.0,
      keywords: ["守序笃定", "匠心积淀", "温暖安全"],
      explanation: "土象能量让你的生命之火极具稳定性。你不需要烟花般的短暂灿烂，你更像壁炉中历经数小时依然散发融融暖意的红炭，代表着最可靠的守护。",
    };
  }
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
  primary: string;
  secondary: string;
  innerColor: string;
  outerColor: string;
}

const ELEMENT_FLAME_PROFILES: Record<string, FlameProfile> = {
  fire: {
    element: "fire",
    primary: "赤金主焰",
    secondary: "白热点火",
    innerColor: "#ffe600",
    outerColor: "#ff3300",
  },
  water: {
    element: "water",
    primary: "雾蓝冷焰",
    secondary: "幽紫潮汐",
    innerColor: "#8ffbff",
    outerColor: "#2e0854",
  },
  air: {
    element: "air",
    primary: "极光紫焰",
    secondary: "青色风羽",
    innerColor: "#e666ff",
    outerColor: "#14ffff",
  },
  earth: {
    element: "earth",
    primary: "熔岩琥珀",
    secondary: "古金余烬",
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
