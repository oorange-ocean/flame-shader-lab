import type { FlamePreset } from "./types";
import { natalRedGold } from "./shaders/natal_red_gold";
import { proceduralCandleFlame } from "./shaders/procedural_candle_flame";
import { volumetricCoreColumn } from "./shaders/volumetric_core_column";
import { emberlightSinglePass } from "./shaders/emberlight_single_pass";
import { synastrySdfWarpCollision } from "./shaders/synastry_sdf_warp_collision";
import { sootySmokePlume } from "./shaders/sooty_smoke_plume";
import { glassFlame } from "./shaders/glass_flame";
import { momentumSmoke } from "./shaders/momentum_smoke";

// 每个 preset 一个文件，放在 src/presets/shaders/ 下；此文件只负责聚合。
export const SHADER_PRESETS: FlamePreset[] = [
  natalRedGold,
  proceduralCandleFlame,
  volumetricCoreColumn,
  emberlightSinglePass,
  synastrySdfWarpCollision,
  sootySmokePlume,
  glassFlame,
  momentumSmoke,
];
