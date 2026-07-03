import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Flame,
  Heart,
  Sliders,
  ChevronRight,
  ChevronLeft,
  Info,
  Sparkles,
  Zap,
  RotateCcw,
  Copy,
  CheckCircle,
  Palette,
  Layers,
  type LucideIcon,
} from "lucide-react";
import ShaderCanvas from "./components/ShaderCanvas";
import Onboarding from "./components/Onboarding";
import AIForge from "./components/AIForge";
import EditorView from "./components/EditorView";
import ReactionLab from "./components/ReactionLab";
import { FLAME_PRESETS, FlamePreset } from "./presets";
import { calculateBirthFlame, AstroResult, ReactionResult } from "./utils/astrology";
import {
  FLAME_MODULES,
  FLAME_PALETTES,
  FLAME_STATES,
  FlameStateId,
  applyFlamePalette,
  applyFlameState,
} from "./flameSystem";

// Helper functions to manage persistence of customized presets
const getSavedParams = (presetId: string, defaultParams: FlamePreset["parameters"]): FlamePreset["parameters"] => {
  try {
    const savedDict = localStorage.getItem("flame_custom_params_dict");
    if (savedDict) {
      const dict = JSON.parse(savedDict);
      if (dict[presetId]) {
        return { ...defaultParams, ...dict[presetId] };
      }
    }
  } catch (e) {
    console.error("Failed to read custom params from localStorage:", e);
  }
  return defaultParams;
};

const saveParams = (presetId: string, params: FlamePreset["parameters"]) => {
  try {
    const savedDict = localStorage.getItem("flame_custom_params_dict");
    const dict = savedDict ? JSON.parse(savedDict) : {};
    dict[presetId] = params;
    localStorage.setItem("flame_custom_params_dict", JSON.stringify(dict));
  } catch (e) {
    console.error("Failed to save custom params to localStorage:", e);
  }
};

const getSavedShader = (presetId: string, defaultShader: string): string => {
  try {
    const savedDict = localStorage.getItem("flame_custom_shader_dict");
    if (savedDict) {
      const dict = JSON.parse(savedDict);
      if (dict[presetId]) {
        return dict[presetId];
      }
    }
  } catch (e) {
    console.error("Failed to read custom shader from localStorage:", e);
  }
  return defaultShader;
};

const saveShader = (presetId: string, shaderCode: string) => {
  try {
    const savedDict = localStorage.getItem("flame_custom_shader_dict");
    const dict = savedDict ? JSON.parse(savedDict) : {};
    dict[presetId] = shaderCode;
    localStorage.setItem("flame_custom_shader_dict", JSON.stringify(dict));
  } catch (e) {
    console.error("Failed to save custom shader to localStorage:", e);
  }
};

const removeSavedState = (presetId: string) => {
  try {
    const savedParams = localStorage.getItem("flame_custom_params_dict");
    if (savedParams) {
      const dict = JSON.parse(savedParams);
      delete dict[presetId];
      localStorage.setItem("flame_custom_params_dict", JSON.stringify(dict));
    }
    const savedShader = localStorage.getItem("flame_custom_shader_dict");
    if (savedShader) {
      const dict = JSON.parse(savedShader);
      delete dict[presetId];
      localStorage.setItem("flame_custom_shader_dict", JSON.stringify(dict));
    }
  } catch (e) {
    console.error("Failed to reset custom state from localStorage:", e);
  }
};

const CATEGORY_LABELS: Record<FlamePreset["category"], string> = {
  natal: "本命",
  transit: "每日",
  synastry: "关系",
  fantasy: "探索",
};

type SidebarTab = "overview" | "states" | "palette" | "alchemy" | "editor" | "synastry";

const SIDEBAR_TABS: Array<{ id: SidebarTab; label: string; Icon: LucideIcon }> = [
  { id: "overview", label: "总览", Icon: Layers },
  { id: "states", label: "状态", Icon: Sliders },
  { id: "palette", label: "焰色", Icon: Palette },
  { id: "alchemy", label: "AI", Icon: Zap },
  { id: "editor", label: "源码", Icon: Info },
  { id: "synastry", label: "合盘", Icon: Heart },
];

export default function App() {
  // Onboarding state - restore from localStorage if exists
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() => {
    return localStorage.getItem("flame_onboarding_done") === "true";
  });
  const [userProfile, setUserProfile] = useState<{
    name: string;
    birthDate: string;
    birthTime: string;
    birthPlace: string;
    element: "fire" | "earth" | "air" | "water";
    flameName: string;
  } | null>(() => {
    const saved = localStorage.getItem("flame_user_profile");
    return saved ? JSON.parse(saved) : null;
  });

  // Reconstruct birth custom preset if user profile exists in localStorage
  const [birthPreset, setBirthPreset] = useState<FlamePreset | null>(() => {
    const saved = localStorage.getItem("flame_user_profile");
    if (saved) {
      try {
        const profile = JSON.parse(saved);
        const result = calculateBirthFlame(profile.name, profile.birthDate, profile.birthTime);
        return {
          id: "birth_custom",
          name: `本命之焰 · ${profile.flameName.split(" · ")[1] || "定制"}`,
          nameEn: `Birth Custom`,
          category: "natal",
          description: result.flameDesc,
          parameters: {
            speed: result.speed,
            turbulence: result.turbulence,
            colorInner: result.innerColor,
            colorOuter: result.outerColor,
            wind: 0.0,
            scale: 1.1,
            intensity: result.intensity,
          },
          shaderCode: FLAME_PRESETS[0].shaderCode,
        };
      } catch (e) {
        console.error("Error reconstructing birth preset:", e);
      }
    }
    return null;
  });

  // Shader configuration states
  const [activePreset, setActivePreset] = useState<FlamePreset>(() => {
    const savedPresetId = localStorage.getItem("flame_active_preset_id");
    if (savedPresetId) {
      if (savedPresetId === "birth_custom") {
        const saved = localStorage.getItem("flame_user_profile");
        if (saved) {
          try {
            const profile = JSON.parse(saved);
            const result = calculateBirthFlame(profile.name, profile.birthDate, profile.birthTime);
            return {
              id: "birth_custom",
              name: `本命之焰 · ${profile.flameName.split(" · ")[1] || "定制"}`,
              nameEn: `Birth Custom`,
              category: "natal",
              description: result.flameDesc,
              parameters: {
                speed: result.speed,
                turbulence: result.turbulence,
                colorInner: result.innerColor,
                colorOuter: result.outerColor,
                wind: 0.0,
                scale: 1.1,
                intensity: result.intensity,
              },
              shaderCode: FLAME_PRESETS[0].shaderCode,
            };
          } catch (e) {
            console.error("Error reconstructing active birth preset:", e);
          }
        }
      } else {
        const found = FLAME_PRESETS.find((p) => p.id === savedPresetId);
        if (found) return found;
      }
    }
    
    // Default fallback: load birth custom if onboarding completed, else first preset
    const saved = localStorage.getItem("flame_user_profile");
    if (saved) {
      try {
        const profile = JSON.parse(saved);
        const result = calculateBirthFlame(profile.name, profile.birthDate, profile.birthTime);
        return {
          id: "birth_custom",
          name: `本命之焰 · ${profile.flameName.split(" · ")[1] || "定制"}`,
          nameEn: `Birth Custom`,
          category: "natal",
          description: result.flameDesc,
          parameters: {
            speed: result.speed,
            turbulence: result.turbulence,
            colorInner: result.innerColor,
            colorOuter: result.outerColor,
            wind: 0.0,
            scale: 1.1,
            intensity: result.intensity,
          },
          shaderCode: FLAME_PRESETS[0].shaderCode,
        };
      } catch (e) {}
    }
    return FLAME_PRESETS[0]; // Default: Natal Red-Gold
  });

  const [customParams, setCustomParams] = useState<FlamePreset["parameters"]>(() => {
    const initialPreset = (() => {
      const savedPresetId = localStorage.getItem("flame_active_preset_id");
      if (savedPresetId) {
        if (savedPresetId === "birth_custom") {
          const saved = localStorage.getItem("flame_user_profile");
          if (saved) {
            try {
              const profile = JSON.parse(saved);
              const result = calculateBirthFlame(profile.name, profile.birthDate, profile.birthTime);
              return {
                id: "birth_custom",
                parameters: {
                  speed: result.speed,
                  turbulence: result.turbulence,
                  colorInner: result.innerColor,
                  colorOuter: result.outerColor,
                  wind: 0.0,
                  scale: 1.1,
                  intensity: result.intensity,
                },
              };
            } catch (e) {}
          }
        } else {
          const found = FLAME_PRESETS.find((p) => p.id === savedPresetId);
          if (found) return found;
        }
      }
      
      const saved = localStorage.getItem("flame_user_profile");
      if (saved) {
        try {
          const profile = JSON.parse(saved);
          const result = calculateBirthFlame(profile.name, profile.birthDate, profile.birthTime);
          return {
            id: "birth_custom",
            parameters: {
              speed: result.speed,
              turbulence: result.turbulence,
              colorInner: result.innerColor,
              colorOuter: result.outerColor,
              wind: 0.0,
              scale: 1.1,
              intensity: result.intensity,
            },
          };
        } catch (e) {}
      }
      return FLAME_PRESETS[0];
    })();

    return getSavedParams(initialPreset.id, initialPreset.parameters);
  });

  const [currentShaderCode, setCurrentShaderCode] = useState<string>(() => {
    const initialPreset = (() => {
      const savedPresetId = localStorage.getItem("flame_active_preset_id");
      if (savedPresetId) {
        if (savedPresetId === "birth_custom") {
          const saved = localStorage.getItem("flame_user_profile");
          if (saved) {
            try {
              const profile = JSON.parse(saved);
              return {
                id: "birth_custom",
                shaderCode: FLAME_PRESETS[0].shaderCode,
              };
            } catch (e) {}
          }
        } else {
          const found = FLAME_PRESETS.find((p) => p.id === savedPresetId);
          if (found) return found;
        }
      }
      
      const saved = localStorage.getItem("flame_user_profile");
      if (saved) {
        try {
          const profile = JSON.parse(saved);
          return {
            id: "birth_custom",
            shaderCode: FLAME_PRESETS[0].shaderCode,
          };
        } catch (e) {}
      }
      return FLAME_PRESETS[0];
    })();

    return getSavedShader(initialPreset.id, initialPreset.shaderCode);
  });

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<SidebarTab>("overview");
  const [selectedStateId, setSelectedStateId] = useState<FlameStateId | null>(null);
  const [copiedExport, setCopiedExport] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);

  // Gemini state
  const [isAlchemyLoading, setIsAlchemyLoading] = useState(false);
  const [alchemyExplanation, setAlchemyExplanation] = useState<string | null>(null);
  const [alchemyError, setAlchemyError] = useState<string | null>(null);

  // Sync parameters when switching presets
  const handleSelectPreset = (preset: FlamePreset) => {
    setActivePreset(preset);
    localStorage.setItem("flame_active_preset_id", preset.id);
    const savedParams = getSavedParams(preset.id, preset.parameters);
    setCustomParams(savedParams);
    const savedCode = getSavedShader(preset.id, preset.shaderCode);
    setCurrentShaderCode(savedCode);
    setCompileError(null);
    setSelectedStateId(null);
  };

  // Onboarding complete handler
  const handleOnboardingComplete = (result: AstroResult & { name: string; birthDate: string; birthTime: string; birthPlace: string }) => {
    const profile = {
      name: result.name,
      birthDate: result.birthDate,
      birthTime: result.birthTime,
      birthPlace: result.birthPlace,
      element: result.element,
      flameName: result.flameName,
    };
    setUserProfile(profile);
    localStorage.setItem("flame_user_profile", JSON.stringify(profile));
    localStorage.setItem("flame_onboarding_done", "true");
    setOnboardingCompleted(true);

    // Build custom preset matching their elements
    const customBirthPreset: FlamePreset = {
      id: "birth_custom",
      name: `本命之焰 · ${result.flameName.split(" · ")[1] || "定制"}`,
      nameEn: `Birth Custom`,
      category: "natal",
      description: result.flameDesc,
      parameters: {
        speed: result.speed,
        turbulence: result.turbulence,
        colorInner: result.innerColor,
        colorOuter: result.outerColor,
        wind: 0.0,
        scale: 1.1,
        intensity: result.intensity,
      },
      shaderCode: FLAME_PRESETS[0].shaderCode, // Use the standard volumetric FBM fire
    };

    setBirthPreset(customBirthPreset);
    handleSelectPreset(customBirthPreset);
  };

  const handleSkipOnboarding = () => {
    localStorage.setItem("flame_onboarding_done", "true");
    setOnboardingCompleted(true);
  };

  const handleResetOnboarding = () => {
    localStorage.removeItem("flame_onboarding_done");
    localStorage.removeItem("flame_user_profile");
    localStorage.removeItem("flame_active_preset_id");
    localStorage.removeItem("flame_custom_params_dict");
    localStorage.removeItem("flame_custom_shader_dict");
    setUserProfile(null);
    setBirthPreset(null);
    setOnboardingCompleted(false);
    
    // Reset to default first preset
    handleSelectPreset(FLAME_PRESETS[0]);
  };

  // Adjust singular parameter
  const handleParamChange = (key: keyof FlamePreset["parameters"], val: any) => {
    setCustomParams((prev) => {
      const updated = {
        ...prev,
        [key]: val,
      };
      saveParams(activePreset.id, updated);
      return updated;
    });
  };

  // GLSL Shader source edit handler
  const handleShaderCodeChange = (newCode: string) => {
    setCurrentShaderCode(newCode);
    saveShader(activePreset.id, newCode);
  };

  const handleResetShader = () => {
    removeSavedState(activePreset.id);
    setCurrentShaderCode(activePreset.shaderCode);
    setCustomParams({ ...activePreset.parameters });
    setCompileError(null);
  };

  const handleResetParams = () => {
    // Revert custom params back to activePreset defaults
    const defaultParams = { ...activePreset.parameters };
    setCustomParams(defaultParams);
    
    // Clean from localStorage
    try {
      const savedDict = localStorage.getItem("flame_custom_params_dict");
      if (savedDict) {
        const dict = JSON.parse(savedDict);
        delete dict[activePreset.id];
        localStorage.setItem("flame_custom_params_dict", JSON.stringify(dict));
      }
    } catch (e) {
      console.error(e);
    }
    setSelectedStateId(null);
  };

  const handleApplyFlameState = (state: (typeof FLAME_STATES)[number]) => {
    const updated = applyFlameState(customParams, state);
    setCustomParams(updated);
    saveParams(activePreset.id, updated);
    setSelectedStateId(state.id);
  };

  const handleApplyPalette = (palette: (typeof FLAME_PALETTES)[number]) => {
    const updated = applyFlamePalette(customParams, palette);
    setCustomParams(updated);
    saveParams(activePreset.id, updated);
  };

  const handleCopyDesignRecipe = async () => {
    const recipe = {
      productLayer: CATEGORY_LABELS[activePreset.category],
      presetId: activePreset.id,
      presetName: activePreset.name,
      flameState: FLAME_STATES.find((state) => state.id === selectedStateId)?.name || "自定义",
      colors: {
        innerCore: customParams.colorInner,
        outerFlame: customParams.colorOuter,
      },
      shaderUniforms: customParams,
      shaderCode: currentShaderCode,
    };

    const recipeText = JSON.stringify(recipe, null, 2);
    const copyWithTextarea = () => {
      const textarea = document.createElement("textarea");
      textarea.value = recipeText;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    };

    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(recipeText);
        } catch {
          copyWithTextarea();
        }
      } else {
        copyWithTextarea();
      }
      setCopiedExport(true);
      setTimeout(() => setCopiedExport(false), 1800);
    } catch (e) {
      console.error("Failed to copy design recipe:", e);
      setCopiedExport(false);
    }
  };

  // Gemini Forge handler
  const handleAIForge = async (prompt: string) => {
    setIsAlchemyLoading(true);
    setAlchemyError(null);
    setAlchemyExplanation(null);

    try {
      const response = await fetch("/api/generate-shader", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          currentShaderCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to forge shader");
      }

      // Update shader and parameters with the forged recipe!
      setCurrentShaderCode(data.shaderCode);
      setCustomParams({
        speed: data.parameters.speed,
        turbulence: data.parameters.turbulence,
        colorInner: data.parameters.colorInner,
        colorOuter: data.parameters.colorOuter,
        wind: data.parameters.wind,
        scale: data.parameters.scale,
        intensity: data.parameters.intensity,
      });

      // Update active preset with custom forged tag
      const forgedPreset = {
        id: "ai_forged",
        name: "炼金之焰 (AI Forged)",
        nameEn: "AI Forged",
        category: "fantasy" as const,
        description: data.explanation || "AI 炼金合成的独特着色器火焰形态。",
        parameters: data.parameters,
        shaderCode: data.shaderCode,
      };

      saveParams("ai_forged", data.parameters);
      saveShader("ai_forged", data.shaderCode);

      setActivePreset(forgedPreset);
      localStorage.setItem("flame_active_preset_id", "ai_forged");

      setAlchemyExplanation(data.explanation);
      // Automatically switch to editor tab to let them inspect or tweak!
      setActiveTab("editor");
    } catch (err: any) {
      console.error(err);
      setAlchemyError(err.message || "An unexpected error occurred during synthesis.");
    } finally {
      setIsAlchemyLoading(false);
    }
  };

  // Relationship Fusion handler
  const handleSynastryFuse = (result: ReactionResult) => {
    const reactionMotion: Record<ReactionResult["intensity"], Pick<FlamePreset["parameters"], "speed" | "turbulence" | "wind" | "scale" | "intensity">> = {
      融合: { speed: 0.9, turbulence: 0.65, wind: 0.0, scale: 1.12, intensity: 1.1 },
      共振: { speed: 1.25, turbulence: 1.15, wind: 0.14, scale: 1.18, intensity: 1.25 },
      蒸发: { speed: 1.45, turbulence: 0.95, wind: 0.22, scale: 1.16, intensity: 1.25 },
      点燃: { speed: 1.9, turbulence: 1.35, wind: 0.36, scale: 1.25, intensity: 1.55 },
      灼伤: { speed: 2.05, turbulence: 1.5, wind: 0.45, scale: 1.3, intensity: 1.65 },
      净化: { speed: 0.75, turbulence: 0.55, wind: -0.08, scale: 1.05, intensity: 1.0 },
    };

    // Generate specialized reaction parameters
    const synastryParams = {
      ...reactionMotion[result.intensity],
      colorInner: result.innerColor,
      colorOuter: result.outerColor,
    };

    // We can use the dynamic Synastry shader source
    const synastryPreset = FLAME_PRESETS.find((p) => p.id === "synastry_resonance") || FLAME_PRESETS[0];
    
    saveParams("synastry_resonance", synastryParams);
    saveShader("synastry_resonance", synastryPreset.shaderCode);

    const dynamicSynastryPreset = {
      ...synastryPreset,
      id: "synastry_resonance",
      parameters: synastryParams,
    };

    setActivePreset(dynamicSynastryPreset);
    localStorage.setItem("flame_active_preset_id", "synastry_resonance");
    setCustomParams(synastryParams);
    setCurrentShaderCode(synastryPreset.shaderCode);
    setSelectedStateId(null);
  };

  const activeModule = FLAME_MODULES.find((module) => module.id === activePreset.category) || FLAME_MODULES[0];
  const presetsForModule = (category: FlamePreset["category"]) => FLAME_PRESETS.filter((preset) => preset.category === category);

  return (
    <div className="w-screen h-screen flex overflow-hidden bg-slate-950 font-sans text-slate-200 select-none relative">
      {/* Onboarding Layer */}
      {!onboardingCompleted && (
        <Onboarding onComplete={handleOnboardingComplete} onSkip={handleSkipOnboarding} />
      )}

      {/* Main WebGL canvas workspace */}
      <div className="flex-1 h-full relative flex flex-col min-w-0">
        <ShaderCanvas
          shaderCode={currentShaderCode}
          parameters={customParams}
          onCompileError={setCompileError}
          onCompileSuccess={() => setCompileError(null)}
        />

        {/* Ambient Top floating header overlay */}
        <div className="absolute top-0 left-0 right-0 p-6 flex items-center justify-between pointer-events-none z-10 select-none">
          <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-900 pointer-events-auto">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center animate-spin-slow">
              <Flame className="w-5 h-5 text-slate-100" />
            </div>
            <div>
              <h1 className="font-display text-sm font-bold tracking-tight text-slate-100 flex items-center gap-1.5">
                人生焰火设计台
                {userProfile && (
                  <span className="text-[10px] font-mono font-medium px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full">
                    {userProfile.name} 的本命
                  </span>
                )}
              </h1>
              <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                Life Flame Shader System · WebGL Live Preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Show compiler alert overlay on canvas */}
            {compileError && (
              <div className="px-3 py-1.5 bg-rose-950/80 backdrop-blur-md border border-rose-500/30 text-rose-300 text-[10px] font-mono rounded-xl flex items-center gap-1.5 shadow-lg shadow-rose-950/50">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                着色器语法错误 (GLSL Compilation Error)
              </div>
            )}

            {!sidebarOpen && (
              <button
                id="btn-sidebar-open"
                onClick={() => setSidebarOpen(true)}
                className="p-2 bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-xl text-slate-300 hover:text-slate-100 transition-colors shadow-lg cursor-pointer"
                title="展开控制面板"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Status panel */}
        <div className="absolute bottom-6 left-6 flex items-center gap-2 bg-slate-950/40 backdrop-blur-md border border-slate-900 px-3 py-1.5 rounded-xl pointer-events-auto z-10 text-[10px] font-mono text-slate-400">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>STATUS: LIVE</span>
          <span className="text-slate-600">|</span>
          <span>GPU RENDERER: ENABLED</span>
          <span className="text-slate-600">|</span>
          <span className="hover:text-orange-400 cursor-pointer transition-colors" onClick={handleResetOnboarding}>
            重新测试本命
          </span>
        </div>
      </div>

      {/* Control panel Sidebar on the right */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="control-sidebar"
            initial={{ opacity: 0, x: 380 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 380 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="w-[380px] h-full border-l border-slate-900 bg-slate-950/95 backdrop-blur-lg flex flex-col relative z-20 shrink-0 select-none shadow-2xl"
          >
            {/* Collapse button */}
            <button
              id="btn-sidebar-close"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-6 -left-10 p-2 bg-slate-900/80 border border-slate-800 rounded-l-xl text-slate-400 hover:text-slate-200 transition-colors pointer-events-auto cursor-pointer"
              title="收起控制面板"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Sidebar Title */}
            <div className="p-6 border-b border-slate-900">
              <div className="flex items-center gap-1.5 mb-2">
                <Flame className="w-4 h-4 text-orange-500 animate-pulse" />
                <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                  Life Flame System
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-slate-100">
                    {activeModule.name}
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1 font-sans">
                    {activeModule.headline}
                  </p>
                </div>
                <span className="shrink-0 px-2 py-1 rounded-md bg-slate-900 text-[10px] font-mono text-orange-300 border border-slate-800">
                  {CATEGORY_LABELS[activePreset.category]}
                </span>
              </div>
              <div className="mt-4 p-3 bg-slate-900/30 border border-slate-900 rounded-xl">
                <p className="text-[10px] font-mono text-slate-500 uppercase mb-1">当前画布</p>
                <p className="text-sm font-semibold text-slate-100">{activePreset.name}</p>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{activePreset.description}</p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="w-5 h-5 rounded-full border border-white/10" style={{ backgroundColor: customParams.colorInner }} />
                  <span className="w-5 h-5 rounded-full border border-white/10" style={{ backgroundColor: customParams.colorOuter }} />
                  <span className="text-[10px] font-mono text-slate-500">
                    {selectedStateId ? FLAME_STATES.find((state) => state.id === selectedStateId)?.name : "自定义状态"}
                  </span>
                </div>
              </div>
            </div>

            {/* Tab navigation headers */}
            <div className="px-4 py-2 border-b border-slate-900/60 bg-slate-950 grid grid-cols-6 gap-1">
              {SIDEBAR_TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  id={`tab-btn-${id}`}
                  onClick={() => setActiveTab(id)}
                  className={`py-1.5 px-1 rounded-lg text-[11px] font-medium transition-colors text-center cursor-pointer flex items-center justify-center gap-1 ${
                    activeTab === id ? "bg-slate-900 text-slate-100 border border-slate-800" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  {label}
                </button>
              ))}
            </div>

            {/* Scrollable tab workspace */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {activeTab === "overview" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-orange-500" />
                      三层焰色系统
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      从“看星盘报告”改为“点亮、偏移、相遇”的火焰工作流。
                    </p>
                  </div>

                  <div className="space-y-4">
                    {FLAME_MODULES.map((module) => {
                      const presets = presetsForModule(module.id);
                      return (
                        <section key={module.id} className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="font-display text-sm font-bold text-slate-100">{module.name}</h4>
                              <p className="text-[11px] text-slate-500 leading-relaxed">{module.job}</p>
                            </div>
                            <span className="text-[10px] font-mono text-slate-600">{presets.length} presets</span>
                          </div>

                          {module.id === "natal" && birthPreset && (
                            <button
                              key={birthPreset.id}
                              id={`btn-preset-${birthPreset.id}`}
                              onClick={() => handleSelectPreset(birthPreset)}
                              className={`w-full p-3 border rounded-xl text-left transition-all hover:translate-x-1 duration-200 cursor-pointer ${
                                activePreset.id === birthPreset.id
                                  ? "bg-orange-500/10 border-orange-500/40"
                                  : "bg-orange-950/5 border-orange-950/30 hover:border-orange-500/30"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-amber-200 flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                                  {birthPreset.name}
                                </span>
                                <span className="text-[10px] font-mono text-orange-400 uppercase">专属</span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{birthPreset.description}</p>
                            </button>
                          )}

                          <div className="grid grid-cols-1 gap-2">
                            {presets.map((preset) => (
                              <button
                                key={preset.id}
                                id={`btn-preset-${preset.id}`}
                                onClick={() => handleSelectPreset(preset)}
                                className={`w-full p-3 border rounded-xl text-left transition-all hover:translate-x-1 duration-200 cursor-pointer ${
                                  activePreset.id === preset.id
                                    ? "bg-slate-900 border-orange-500/40 shadow-lg shadow-orange-950/20"
                                    : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`font-semibold text-sm ${activePreset.id === preset.id ? "text-orange-400" : "text-slate-200"}`}>
                                    {preset.name}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500 uppercase">
                                    {CATEGORY_LABELS[preset.category]}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{preset.description}</p>
                              </button>
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === "states" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-orange-500" />
                      今日状态
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      六个产品状态直接映射到火焰速度、噪声、偏移、体积和亮度。
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {FLAME_STATES.map((state) => (
                      <button
                        key={state.id}
                        id={`btn-flame-state-${state.id}`}
                        type="button"
                        onClick={() => handleApplyFlameState(state)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selectedStateId === state.id
                            ? "bg-orange-500/10 border-orange-500/40 text-orange-100"
                            : "bg-slate-900/30 border-slate-900 text-slate-300 hover:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm">{state.name}</span>
                          <span className="text-[10px] font-mono text-slate-500">{state.scoreRange}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-400 mt-1">{state.productMeaning}</p>
                      </button>
                    ))}
                  </div>

                  {selectedStateId && (
                    <div className="p-3 bg-slate-900/30 border border-slate-900 rounded-xl">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">视觉目标</span>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {FLAME_STATES.find((state) => state.id === selectedStateId)?.visualGoal}
                      </p>
                    </div>
                  )}

                  <div className="space-y-4 bg-slate-900/30 p-4 border border-slate-900 rounded-xl">
                    {[
                      ["speed", "燃烧速度", customParams.speed, "0.1", "3.0"],
                      ["turbulence", "噪声流动", customParams.turbulence, "0.1", "3.0"],
                      ["wind", "焰色偏移", customParams.wind, "-1.5", "1.5"],
                      ["scale", "体积绽放", customParams.scale, "0.5", "2.5"],
                      ["intensity", "能量亮度", customParams.intensity, "0.5", "2.5"],
                    ].map(([key, label, value, min, max]) => (
                      <div key={key as string}>
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                          <span className="text-slate-400 uppercase">{label as string}</span>
                          <span className="text-orange-400 font-bold">{(value as number).toFixed(1)}</span>
                        </div>
                        <input
                          id={`slider-${key}`}
                          type="range"
                          min={min as string}
                          max={max as string}
                          step="0.1"
                          value={value as number}
                          onChange={(e) => handleParamChange(key as keyof FlamePreset["parameters"], parseFloat(e.target.value))}
                          className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="btn-param-reset"
                      onClick={handleResetParams}
                      className="py-2 border border-slate-900 bg-slate-900/20 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-900/60 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      重置
                    </button>
                    <button
                      id="btn-copy-design-recipe"
                      onClick={handleCopyDesignRecipe}
                      className="py-2 border border-orange-500/20 bg-orange-500/10 text-orange-300 hover:text-orange-100 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedExport ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedExport ? "已复制" : "导出配方"}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "palette" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-orange-500" />
                      焰色系统
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      本命主焰、副焰、今日偏移与关系反应用同一套色彩语言维护。
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {FLAME_PALETTES.map((palette) => (
                      <button
                        key={palette.id}
                        id={`btn-flame-palette-${palette.id}`}
                        type="button"
                        onClick={() => handleApplyPalette(palette)}
                        className="w-full p-3 border rounded-xl text-left transition-all hover:translate-x-1 duration-200 cursor-pointer bg-slate-900/20 border-slate-900 hover:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-full border border-white/10 shrink-0" style={{ backgroundColor: palette.inner }} />
                            <span className="w-5 h-5 rounded-full border border-white/10 shrink-0" style={{ backgroundColor: palette.outer }} />
                            <span className="font-semibold text-sm text-slate-200 truncate">{palette.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">{palette.role}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{palette.meaning}</p>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4 bg-slate-900/30 border border-slate-900 rounded-xl">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">
                        主焰核心
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="slider-color-inner"
                          type="color"
                          value={customParams.colorInner}
                          onChange={(e) => handleParamChange("colorInner", e.target.value)}
                          className="w-10 h-7 bg-transparent border-0 rounded cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-slate-400">{customParams.colorInner}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">
                        副焰外沿
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="slider-color-outer"
                          type="color"
                          value={customParams.colorOuter}
                          onChange={(e) => handleParamChange("colorOuter", e.target.value)}
                          className="w-10 h-7 bg-transparent border-0 rounded cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-slate-400">{customParams.colorOuter}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "alchemy" && (
                <AIForge
                  onForge={handleAIForge}
                  isLoading={isAlchemyLoading}
                  explanation={alchemyExplanation}
                  error={alchemyError}
                />
              )}

              {activeTab === "editor" && (
                <div className="h-full">
                  <EditorView
                    code={currentShaderCode}
                    onChange={handleShaderCodeChange}
                    compileError={compileError}
                    onReset={handleResetShader}
                  />
                </div>
              )}

              {activeTab === "synastry" && (
                <ReactionLab
                  userElement={userProfile?.element || null}
                  userName={userProfile?.name || "观星者"}
                  onFuse={handleSynastryFuse}
                />
              )}
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-slate-900 text-center text-[10px] font-mono text-slate-600 flex items-center justify-center gap-1 bg-slate-950/60 select-none">
              <span>DESIGNED BY LIFE-FLAME LAB</span>
              <span>•</span>
              <span>2026</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
