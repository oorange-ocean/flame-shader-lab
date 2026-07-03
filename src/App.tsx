import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Flame,
  Wand2,
  Code,
  Heart,
  Sliders,
  ChevronRight,
  ChevronLeft,
  X,
  Volume2,
  VolumeX,
  Info,
  Sparkles,
  Zap,
  RotateCcw,
  RefreshCw,
  Github,
} from "lucide-react";
import ShaderCanvas from "./components/ShaderCanvas";
import Onboarding from "./components/Onboarding";
import AIForge from "./components/AIForge";
import EditorView from "./components/EditorView";
import ReactionLab from "./components/ReactionLab";
import { FLAME_PRESETS, FlamePreset } from "./presets";
import { calculateBirthFlame, AstroResult, ReactionResult } from "./utils/astrology";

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
  const [activeTab, setActiveTab] = useState<"presets" | "tuning" | "alchemy" | "editor" | "synastry">("presets");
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
    // Generate specialized reaction parameters
    const synastryParams = {
      speed: 1.5,
      turbulence: 0.8,
      colorInner: result.innerColor,
      colorOuter: result.outerColor,
      wind: result.intensity === "爆燃融铸" ? 0.4 : result.intensity === "蒸汽共鸣" ? 0.2 : 0.0,
      scale: 1.1,
      intensity: 1.3,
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
  };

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
                Flame Shader Lab
                {userProfile && (
                  <span className="text-[10px] font-mono font-medium px-2 py-0.5 bg-orange-500/10 text-orange-400 rounded-full">
                    {userProfile.name} 的本命
                  </span>
                )}
              </h1>
              <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                WebGL ES 1.00 Procedural Flame Renderer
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
              <div className="flex items-center gap-1.5 mb-1">
                <Flame className="w-4 h-4 text-orange-500 animate-pulse" />
                <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">
                  着色器炼金工房
                </span>
              </div>
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-100">
                {activePreset.name}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed mt-1 font-sans">
                {activePreset.description}
              </p>
            </div>

            {/* Tab navigation headers */}
            <div className="px-4 py-2 border-b border-slate-900/60 bg-slate-950 flex gap-1">
              <button
                id="tab-btn-presets"
                onClick={() => setActiveTab("presets")}
                className={`flex-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors text-center cursor-pointer ${
                  activeTab === "presets" ? "bg-slate-900 text-slate-100" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                谱系
              </button>
              <button
                id="tab-btn-tuning"
                onClick={() => setActiveTab("tuning")}
                className={`flex-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors text-center cursor-pointer ${
                  activeTab === "tuning" ? "bg-slate-900 text-slate-100" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                调校
              </button>
              <button
                id="tab-btn-alchemy"
                onClick={() => setActiveTab("alchemy")}
                className={`flex-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors text-center cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === "alchemy" ? "bg-orange-500/10 text-orange-400 border border-orange-500/20" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Zap className="w-3 h-3 text-orange-500" />
                AI炼制
              </button>
              <button
                id="tab-btn-editor"
                onClick={() => setActiveTab("editor")}
                className={`flex-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors text-center cursor-pointer ${
                  activeTab === "editor" ? "bg-slate-900 text-slate-100" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                源码
              </button>
              <button
                id="tab-btn-synastry"
                onClick={() => setActiveTab("synastry")}
                className={`flex-1 py-1.5 px-1 rounded-lg text-xs font-medium transition-colors text-center cursor-pointer flex items-center justify-center gap-0.5 ${
                  activeTab === "synastry" ? "bg-pink-500/10 text-pink-400 border border-pink-500/20" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Heart className="w-3 h-3 text-pink-500 shrink-0" />
                合盘
              </button>
            </div>

            {/* Scrollable tab workspace */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {activeTab === "presets" && (
                <div className="space-y-4">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
                    【 能量焰色谱系 Presets 】
                  </span>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Reconstructed birth customized preset */}
                    {birthPreset && (
                      <button
                        key={birthPreset.id}
                        id={`btn-preset-${birthPreset.id}`}
                        onClick={() => handleSelectPreset(birthPreset)}
                        className={`w-full p-4 border rounded-2xl text-left transition-all hover:translate-x-1 duration-200 flex flex-col gap-1 cursor-pointer group relative overflow-hidden ${
                          activePreset.id === birthPreset.id
                            ? "bg-gradient-to-b from-slate-900 to-slate-950 border-orange-500/40 shadow-lg shadow-orange-950/20"
                            : "bg-orange-950/5 border-orange-950/30 hover:border-orange-500/30"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-display text-sm font-bold group-hover:text-orange-400 transition-colors flex items-center gap-1.5 ${
                              activePreset.id === birthPreset.id ? "text-orange-400" : "text-amber-200"
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                            {birthPreset.name}
                          </span>
                          <span className="text-[10px] font-mono text-orange-400 uppercase">
                            本命专属
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                          {birthPreset.description}
                        </p>
                      </button>
                    )}

                    {FLAME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        id={`btn-preset-${preset.id}`}
                        onClick={() => handleSelectPreset(preset)}
                        className={`w-full p-4 border rounded-2xl text-left transition-all hover:translate-x-1 duration-200 flex flex-col gap-1 cursor-pointer group ${
                          activePreset.id === preset.id
                            ? "bg-gradient-to-b from-slate-900 to-slate-950 border-orange-500/40 shadow-lg shadow-orange-950/20"
                            : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-display text-sm font-bold group-hover:text-orange-400 transition-colors ${
                              activePreset.id === preset.id ? "text-orange-400" : "text-slate-200"
                            }`}
                          >
                            {preset.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 uppercase">
                            {preset.category === "natal"
                              ? "本命"
                              : preset.category === "transit"
                              ? "流日"
                              : preset.category === "synastry"
                              ? "关系"
                              : "幻想"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                          {preset.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "tuning" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-orange-500" />
                      焰芯参数微调 (Uniform Controllers)
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      修改 WebGL 片元着色器内声明的全局 uniform 常量，控制数学噪声的大小及物理形态。
                    </p>
                  </div>

                  {/* Sliders Container */}
                  <div className="space-y-4 bg-slate-900/30 p-4 border border-slate-900 rounded-2xl">
                    {/* Colors Pickers */}
                    <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-900">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">
                          内焰核心颜色 (Inner Core)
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
                          外围烟焰颜色 (Outer Flame)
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

                    {/* Speed Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-400 uppercase">时间流速 u_speed</span>
                        <span className="text-orange-400 font-bold">{customParams.speed.toFixed(1)}x</span>
                      </div>
                      <input
                        id="slider-speed"
                        type="range"
                        min="0.1"
                        max="3.0"
                        step="0.1"
                        value={customParams.speed}
                        onChange={(e) => handleParamChange("speed", parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Turbulence Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-400 uppercase">湍流噪声 u_turbulence</span>
                        <span className="text-orange-400 font-bold">{customParams.turbulence.toFixed(1)}</span>
                      </div>
                      <input
                        id="slider-turbulence"
                        type="range"
                        min="0.1"
                        max="3.0"
                        step="0.1"
                        value={customParams.turbulence}
                        onChange={(e) => handleParamChange("turbulence", parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Wind Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-400 uppercase">气流偏斜 u_wind</span>
                        <span className="text-orange-400 font-bold">
                          {customParams.wind > 0 ? `右偏 +${customParams.wind.toFixed(1)}` : customParams.wind < 0 ? `左偏 ${customParams.wind.toFixed(1)}` : "垂直静止"}
                        </span>
                      </div>
                      <input
                        id="slider-wind"
                        type="range"
                        min="-1.5"
                        max="1.5"
                        step="0.1"
                        value={customParams.wind}
                        onChange={(e) => handleParamChange("wind", parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Scale Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-400 uppercase">体积绽放 u_scale</span>
                        <span className="text-orange-400 font-bold">{customParams.scale.toFixed(1)}</span>
                      </div>
                      <input
                        id="slider-scale"
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={customParams.scale}
                        onChange={(e) => handleParamChange("scale", parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Intensity Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-400 uppercase">能量亮度 u_intensity</span>
                        <span className="text-orange-400 font-bold">{customParams.intensity.toFixed(1)}</span>
                      </div>
                      <input
                        id="slider-intensity"
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={customParams.intensity}
                        onChange={(e) => handleParamChange("intensity", parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Reset config buttons */}
                  <button
                    id="btn-param-reset"
                    onClick={handleResetParams}
                    className="w-full py-2 border border-slate-900 bg-slate-900/20 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-900/60 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重置当前预设参数
                  </button>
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
