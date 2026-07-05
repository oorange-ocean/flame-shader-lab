import type { FlamePreset } from "./types";
import { SHADER_PRESETS } from "./shaderPresets";
import { PRODUCT_PRESETS } from "./productPresets";

export * from "./types";
export { SHADER_PRESETS } from "./shaderPresets";
export { PRODUCT_PRESETS } from "./productPresets";

const PRESET_ORDER = [
  "natal_red_gold",
  "transit_mist_blue",
  "candlelight_peace",
  "ghost_green",
  "procedural_candle_flame",
  "volumetric_core_column",
  "emberlight_single_pass",
  "synastry_sdf_warp_collision",
  "sooty_smoke_plume",
  "glass_flame",
  "momentum_smoke",
  "void_darkness",
];

const PRESETS_BY_ID = new Map<string, FlamePreset>(
  [...SHADER_PRESETS, ...PRODUCT_PRESETS].map((preset) => [preset.id, preset]),
);

export const FLAME_PRESETS: FlamePreset[] = PRESET_ORDER.map((id) => {
  const preset = PRESETS_BY_ID.get(id);
  if (!preset) {
    throw new Error(`Missing flame preset: ${id}`);
  }
  return preset;
});
