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
  intensity: "蒸汽共鸣" | "爆燃融铸" | "镜像孪生" | "温火守候";
  innerColor: string;
  outerColor: string;
  description: string;
  tips: string;
}

export const calculateReaction = (el1: string, el2: string): ReactionResult => {
  // fire + water
  if ((el1 === "fire" && el2 === "water") || (el1 === "water" && el2 === "fire")) {
    return {
      title: "蒸汽共振 (Steam Resonance)",
      score: 88,
      intensity: "蒸汽共鸣",
      innerColor: "#e066ff",
      outerColor: "#00e5ee",
      description: "当绝对的力量遇到深邃的直觉，你们激荡出大片缥缈的粉紫色蒸汽，交界处电荷共鸣。这是一次充满张力、令人欲罢不能的强烈吸引。",
      tips: "火需要水来冷静，水需要火来点燃热情。但注意节奏，否则火易被扑灭，水易被烧干。保持边界是共燃的关键。",
    };
  }
  // fire + fire
  if (el1 === "fire" && el2 === "fire") {
    return {
      title: "太阳耀斑 (Solar Flare / 瞬间爆燃)",
      score: 95,
      intensity: "爆燃融铸",
      innerColor: "#ffffff",
      outerColor: "#ff1493",
      description: "两团太阳般狂热的火焰猛烈相撞，瞬间产生毁灭性的电磁能量。这是一种极度耀眼、充满戏剧性与开创性的白热化关系。",
      tips: "激情无人能敌，但请注意过热容易灼伤彼此。学会在狂欢后给彼此留出冷却和独处的空间，防止虚脱熄灭。",
    };
  }
  // air + fire
  if ((el1 === "air" && el2 === "fire") || (el1 === "fire" && el2 === "air")) {
    return {
      title: "燎原之风 (Wildfire Breath)",
      score: 92,
      intensity: "爆燃融铸",
      innerColor: "#ff9900",
      outerColor: "#39ff14",
      description: "风助火势，风象的智慧火花瞬间卷入火象的熊熊烈焰，形成直冲云霄的卷风火龙卷。思想与行动在此刻完美咬合，极具表现力。",
      tips: "风给火提供了最充分的施展空间，火赋予风切实的质感。是非常完美的创造和创业组合，但千万不要光说不练。",
    };
  }
  // water + air
  if ((el1 === "water" && el2 === "air") || (el1 === "air" && el2 === "water")) {
    return {
      title: "幽浮霓虹 (Nebula Wisp)",
      score: 75,
      intensity: "镜像孪生",
      innerColor: "#00ffff",
      outerColor: "#8b008b",
      description: "湿润的水雾与灵动的风在虚空相遇，凝结成一团散发荧光、变幻莫测的精灵之焰。你们之间充满神交和天马行空的哲学讨论。",
      tips: "思维极其合拍，充满了柏拉图式的灵魂默契。但需要警惕关系落不到实处，多在现实世界中一起做一些扎实的事情吧。",
    };
  }
  // earth + earth
  if (el1 === "earth" && el2 === "earth") {
    return {
      title: "磐石晶簇 (Amber Crystalline)",
      score: 85,
      intensity: "温火守候",
      innerColor: "#ffd700",
      outerColor: "#5c3317",
      description: "两颗厚重安稳的灵魂。火焰像古老的琥珀或熔岩晶簇，以几乎看不出移动的极慢速度在漫长岁月中稳定燃烧，极具安全感。",
      tips: "你们是世俗和感情中最踏实牢固的港湾。然而长期稳固也容易缺乏新鲜感，适度增加一些仪式感和未知探险能让火重焕生机。",
    };
  }
  // earth + water
  if ((el1 === "earth" && el2 === "water") || (el1 === "water" && el2 === "earth")) {
    return {
      title: "沃土之泉 (Rich Oasis)",
      score: 90,
      intensity: "温火守候",
      innerColor: "#32cd32",
      outerColor: "#228b22",
      description: "水流滋润了干涸的土壤，在熔岩大地开垦出绿色的丰饶绿洲。这是一股极具滋养力的暖意火焰，代表长期温火守护，平静而极其治愈。",
      tips: "极其般配的天然组合。一方给予滋养，另一方给予厚实框架。多沟通内心深处细微的情感变化，能让绿洲更加丰盈。",
    };
  }
  // earth + fire
  if ((el1 === "earth" && el2 === "fire") || (el1 === "fire" && el2 === "earth")) {
    return {
      title: "地幔岩浆 (Mantle Lava)",
      score: 80,
      intensity: "温火守候",
      innerColor: "#ff3300",
      outerColor: "#3d1000",
      description: "烈火深入地壳，将磐石融化为暗流涌动的地下熔岩。外表平静如常，内心岩浆翻滚，极具深度爆发力，情感和责任感相互锁定。",
      tips: "一方提供无限安全壁垒，一方激发雄心壮志。但如果产生矛盾容易冷战，火象的急躁容易撞上土象的执拗，需要及时把话说开。",
    };
  }
  // air + earth
  return {
    title: "飞尘流霞 (Dusty Sunset Glow)",
    score: 70,
    intensity: "镜像孪生",
    innerColor: "#ffd700",
    outerColor: "#708090",
    description: "风拂过广袤的荒漠，卷起一层金色的飞沙，在夕阳的照射下，火焰呈现出一层深灰黄色的柔和烟霞，充满哲思与冷寂感。",
    tips: "一个务实沉稳，一个思想灵动。容易在现实执行力（土）和抽象思维（风）中产生认知分歧，学着欣赏对方独特的生命逻辑能突破局限。",
  };
};
