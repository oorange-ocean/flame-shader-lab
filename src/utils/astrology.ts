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
