export interface ShadertoyPassInput {
  channel: 0 | 1 | 2 | 3;
  source: "buffer" | "noise" | "self";
  passId?: string;
}

export interface ShadertoyRenderPass {
  id: string;
  name: string;
  type: "buffer" | "image";
  code: string;
  inputs?: ShadertoyPassInput[];
}

export interface FlamePreset {
  id: string;
  name: string;
  nameEn: string;
  category: "natal" | "transit" | "fantasy";
  description: string;
  technique?: string;
  techTags?: string[];
  sourceLabel?: string;
  sourceUrl?: string;
  commonCode?: string;
  soundCode?: string;
  renderPasses?: ShadertoyRenderPass[];
  /** buffer pass 用半精度浮点纹理（可存负值/超 1 的值，流体模拟类反馈必需），不支持时退回 8-bit */
  floatBuffers?: boolean;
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
