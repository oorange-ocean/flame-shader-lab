import type { FlamePreset } from "./types";
import { transitMistBlue } from "./products/transit_mist_blue";
import { candlelightPeace } from "./products/candlelight_peace";
import { ghostGreen } from "./products/ghost_green";
import { voidDarkness } from "./products/void_darkness";

// 每个 preset 一个文件，放在 src/presets/products/ 下；此文件只负责聚合。
export const PRODUCT_PRESETS: FlamePreset[] = [
  transitMistBlue,
  candlelightPeace,
  ghostGreen,
  voidDarkness,
];
