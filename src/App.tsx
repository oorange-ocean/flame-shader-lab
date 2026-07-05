import { useEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent as ReactMouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Flame,
  Save,
  Heart,
  Sliders,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Info,
  RotateCcw,
  Pencil,
  Copy,
  CheckCircle,
  Palette,
  LogOut,
  UserRound,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import ShaderCanvas from "./components/ShaderCanvas";
import EditorView from "./components/EditorView";
import ReactionLab from "./components/ReactionLab";
import { FLAME_PRESETS, FlamePreset } from "./presets";
import { ReactionResult } from "./utils/astrology";
import {
  FLAME_PALETTES,
  FLAME_REACTIONS,
  FLAME_STATES,
  DEFAULT_FLAME_DESIGN_SYSTEM,
  ZODIAC_SIGNS,
  type FlameDesignSystem,
  type FlamePalette,
  type FlamePaletteRole,
  type FlameReaction,
  type FlameState,
  type FlameStateId,
  applyFlamePalette,
  applyFlameReaction,
  applyFlameState,
  makeShaderMotionMap,
  updatePaletteFromParams,
  updateReactionFromParams,
  updateStateFromParams,
} from "./flameSystem";

const ACTIVE_USER_ID_KEY = "flame_active_user_id";
const SHADER_PROTOTYPE_IDS = new Set(["natal_red_gold", "procedural_candle_flame", "volumetric_core_column", "emberlight_single_pass"]);

const scopedStorageKey = (key: string) => {
  const userId = localStorage.getItem(ACTIVE_USER_ID_KEY);
  return userId ? `${key}:${userId}` : key;
};

// Helper functions to manage persistence of customized presets
const getSavedParams = (presetId: string, defaultParams: FlamePreset["parameters"]): FlamePreset["parameters"] => {
  if (SHADER_PROTOTYPE_IDS.has(presetId)) {
    return { ...defaultParams };
  }

  try {
    const savedDict = localStorage.getItem(scopedStorageKey("flame_custom_params_dict"));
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
  if (SHADER_PROTOTYPE_IDS.has(presetId)) {
    return;
  }

  try {
    const savedDict = localStorage.getItem(scopedStorageKey("flame_custom_params_dict"));
    const dict = savedDict ? JSON.parse(savedDict) : {};
    dict[presetId] = params;
    localStorage.setItem(scopedStorageKey("flame_custom_params_dict"), JSON.stringify(dict));
  } catch (e) {
    console.error("Failed to save custom params to localStorage:", e);
  }
};

const getSavedShader = (presetId: string, defaultShader: string): string => {
  if (SHADER_PROTOTYPE_IDS.has(presetId)) {
    return defaultShader;
  }

  try {
    const savedDict = localStorage.getItem(scopedStorageKey("flame_custom_shader_dict"));
    if (savedDict) {
      const dict = JSON.parse(savedDict);
      if (dict[presetId]) {
        if (
          presetId === "procedural_candle_flame" &&
          typeof dict[presetId] === "string" &&
          dict[presetId].includes("flameUV1 = screenUV / 9.25 + iTime")
        ) {
          return defaultShader;
        }
        if (typeof dict[presetId] === "string" && dict[presetId].includes("col * xorCol.rgb")) {
          return defaultShader;
        }
        return dict[presetId];
      }
    }
  } catch (e) {
    console.error("Failed to read custom shader from localStorage:", e);
  }
  return defaultShader;
};

const saveShader = (presetId: string, shaderCode: string) => {
  if (SHADER_PROTOTYPE_IDS.has(presetId)) {
    return;
  }

  try {
    const savedDict = localStorage.getItem(scopedStorageKey("flame_custom_shader_dict"));
    const dict = savedDict ? JSON.parse(savedDict) : {};
    dict[presetId] = shaderCode;
    localStorage.setItem(scopedStorageKey("flame_custom_shader_dict"), JSON.stringify(dict));
  } catch (e) {
    console.error("Failed to save custom shader to localStorage:", e);
  }
};

const removeSavedState = (presetId: string) => {
  try {
    const savedParamsKey = scopedStorageKey("flame_custom_params_dict");
    const savedParams = localStorage.getItem(savedParamsKey);
    if (savedParams) {
      const dict = JSON.parse(savedParams);
      delete dict[presetId];
      localStorage.setItem(savedParamsKey, JSON.stringify(dict));
    }
    const savedShaderKey = scopedStorageKey("flame_custom_shader_dict");
    const savedShader = localStorage.getItem(savedShaderKey);
    if (savedShader) {
      const dict = JSON.parse(savedShader);
      delete dict[presetId];
      localStorage.setItem(savedShaderKey, JSON.stringify(dict));
    }
  } catch (e) {
    console.error("Failed to reset custom state from localStorage:", e);
  }
};

const CATEGORY_LABELS: Record<FlamePreset["category"], string> = {
  natal: "焰色",
  transit: "状态",
  synastry: "关系",
  fantasy: "探索",
};

const SHADER_PRESET_IDS = SHADER_PROTOTYPE_IDS;
const SHADER_PRESETS = FLAME_PRESETS.filter((preset) => SHADER_PRESET_IDS.has(preset.id));
const DEFAULT_SHADER_PRESET = SHADER_PRESETS[0] || FLAME_PRESETS[0];

type SidebarTab = "shader" | "states" | "palette" | "editor" | "synastry";

const SIDEBAR_TABS: Array<{ id: SidebarTab; label: string; Icon: LucideIcon }> = [
  { id: "shader", label: "Shader", Icon: Flame },
  { id: "palette", label: "焰色", Icon: Palette },
  { id: "states", label: "状态", Icon: Sliders },
  { id: "synastry", label: "合盘", Icon: Heart },
  { id: "editor", label: "源码", Icon: Info },
];

interface ReactionPreview {
  userParams: FlamePreset["parameters"];
  partnerParams: FlamePreset["parameters"];
  resultParams: FlamePreset["parameters"];
  result: ReactionResult;
  startedAt: number;
  durationMs: number;
}

interface AuthUser {
  id: string;
  name: string;
  email: string;
}

const makeFlameParams = (
  colorInner: string,
  colorOuter: string,
  motion: Partial<FlamePreset["parameters"]> = {},
): FlamePreset["parameters"] => ({
  speed: motion.speed ?? 1,
  turbulence: motion.turbulence ?? 0.75,
  colorInner,
  colorOuter,
  wind: motion.wind ?? 0,
  scale: motion.scale ?? 1,
  intensity: motion.intensity ?? 1.15,
});

function FlameSwatch({
  core,
  edge,
  className = "w-5 h-5",
}: {
  core: string;
  edge: string;
  className?: string;
}) {
  return (
    <span
      className={`${className} rounded-full border border-white/10 shrink-0 shadow-[0_0_14px_rgba(249,115,22,0.22)]`}
      style={{
        background: `radial-gradient(circle at 38% 35%, #ffffff 0%, ${core} 32%, ${edge} 78%)`,
      }}
    />
  );
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: (user: AuthUser) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { name, email, password } : { email, password }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "认证失败");
      onAuthenticated(payload.user);
    } catch (error: any) {
      setError(error.message || "认证失败");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-screen h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(249,115,22,0.18)_0%,transparent_42%),radial-gradient(circle_at_58%_64%,rgba(14,165,233,0.12)_0%,transparent_38%)]" />
      <div className="relative w-full max-w-md border border-slate-800 bg-slate-950/85 backdrop-blur-xl rounded-2xl p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-7">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
            <Flame className="w-5 h-5 text-orange-300" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold">人生焰火设计台</h1>
            <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">Personal Design Workspace</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-900/60 border border-slate-800 rounded-xl p-1 mb-6">
          {(["login", "register"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setMode(item);
                setError(null);
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === item ? "bg-orange-500/15 text-orange-200" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {item === "login" ? "登录" : "注册"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <label className="block">
              <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">名字</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full py-3 px-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-orange-500"
                placeholder="设计师名字"
              />
            </label>
          )}
          <label className="block">
            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">邮箱</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full py-3 px-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-orange-500"
              placeholder="designer@example.com"
            />
          </label>
          <label className="block">
            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full py-3 px-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-orange-500"
              placeholder="至少 8 位"
            />
          </label>

          {error && (
            <p className="text-xs text-rose-300 leading-relaxed bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-orange-500 text-slate-950 font-semibold text-sm hover:bg-orange-400 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isSubmitting ? "处理中..." : mode === "login" ? "进入工作台" : "创建个人工作台"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "authenticated" | "anonymous">("loading");

  const getInitialPreset = () => {
    const savedPresetId = localStorage.getItem(scopedStorageKey("flame_active_preset_id"));
    if (savedPresetId) {
      const found = SHADER_PRESETS.find((preset) => preset.id === savedPresetId);
      if (found) return found;
    }
    return DEFAULT_SHADER_PRESET;
  };

  // Shader configuration states
  const [activePreset, setActivePreset] = useState<FlamePreset>(() => getInitialPreset());

  const [customParams, setCustomParams] = useState<FlamePreset["parameters"]>(() => {
    const initialPreset = getInitialPreset();
    return getSavedParams(initialPreset.id, initialPreset.parameters);
  });

  const [currentShaderCode, setCurrentShaderCode] = useState<string>(() => {
    const initialPreset = getInitialPreset();
    return getSavedShader(initialPreset.id, initialPreset.shaderCode);
  });

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(420);
  const [activeTab, setActiveTab] = useState<SidebarTab>("shader");
  const [selectedStateId, setSelectedStateId] = useState<FlameStateId | null>(null);
  const [selectedPaletteId, setSelectedPaletteId] = useState<string | null>(null);
  const [editingPaletteId, setEditingPaletteId] = useState<string | null>(null);
  const [selectedReactionId, setSelectedReactionId] = useState<FlameReaction["id"] | null>(null);
  const [copiedExport, setCopiedExport] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reactionPreview, setReactionPreview] = useState<ReactionPreview | null>(null);
  const [reactionProgress, setReactionProgress] = useState(0);
  const [designSystem, setDesignSystem] = useState<FlameDesignSystem>(DEFAULT_FLAME_DESIGN_SYSTEM);
  const [designFiles, setDesignFiles] = useState<Record<string, string> | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">("loading");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [paletteSaveNotice, setPaletteSaveNotice] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  const restoreClientWorkspace = (user: AuthUser) => {
    localStorage.setItem(ACTIVE_USER_ID_KEY, user.id);
    const restoredPreset = getInitialPreset();
    setActivePreset(restoredPreset);
    setCustomParams(getSavedParams(restoredPreset.id, restoredPreset.parameters));
    setCurrentShaderCode(getSavedShader(restoredPreset.id, restoredPreset.shaderCode));
    setSelectedStateId(null);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
    setActiveTab("shader");
  };

  const handleAuthenticated = (user: AuthUser) => {
    setAuthUser(user);
    setAuthStatus("authenticated");
    restoreClientWorkspace(user);
  };

  useEffect(() => {
    let cancelled = false;

    const loadCurrentUser = async () => {
      try {
        const response = await fetch("/api/auth/me");
        const payload = await response.json();
        if (cancelled) return;
        if (payload.user) {
          handleAuthenticated(payload.user);
        } else {
          setAuthStatus("anonymous");
          setSaveStatus("idle");
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load current user:", error);
        setAuthStatus("anonymous");
        setSaveStatus("idle");
      }
    };

    loadCurrentUser();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadDesignAssets = async () => {
      if (!authUser) return;

      try {
        const response = await fetch("/api/flame-design");
        const payload = await response.json();
        if (response.status === 401) {
          setAuthUser(null);
          setAuthStatus("anonymous");
          throw new Error(payload.error || "请先登录。");
        }
        if (!response.ok) throw new Error(payload.error || "无法读取设计资产文件");
        if (cancelled) return;
        setDesignSystem(payload.design || DEFAULT_FLAME_DESIGN_SYSTEM);
        setDesignFiles(payload.files || null);
        setSaveStatus("saved");
      } catch (error: any) {
        if (cancelled) return;
        console.error("Failed to load flame design assets:", error);
        setSaveError(error.message || "无法读取设计资产文件");
        setSaveStatus("error");
      }
    };

    loadDesignAssets();

    return () => {
      cancelled = true;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [authUser?.id]);

  const persistDesignSystem = (nextDesign: FlameDesignSystem) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    setSaveStatus("saving");
    setSaveError(null);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/flame-design", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ design: nextDesign }),
        });
        const payload = await response.json();
        if (response.status === 401) {
          setAuthUser(null);
          setAuthStatus("anonymous");
          throw new Error(payload.error || "请先登录。");
        }
        if (!response.ok) throw new Error(payload.error || "保存设计资产失败");
        setDesignSystem(payload.design || nextDesign);
        setDesignFiles(payload.files || null);
        setSaveStatus("saved");
      } catch (error: any) {
        console.error("Failed to save flame design assets:", error);
        setSaveError(error.message || "保存设计资产失败");
        setSaveStatus("error");
      }
    }, 500);
  };

  const updateDesignSystem = (updater: (current: FlameDesignSystem) => FlameDesignSystem) => {
    setDesignSystem((current) => {
      const next = updater(current);
      persistDesignSystem(next);
      return next;
    });
  };

  const saveDesignSystemNow = async (nextDesign: FlameDesignSystem) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    setSaveStatus("saving");
    setSaveError(null);
    const response = await fetch("/api/flame-design", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ design: nextDesign }),
    });
    const payload = await response.json();
    if (response.status === 401) {
      setAuthUser(null);
      setAuthStatus("anonymous");
      throw new Error(payload.error || "请先登录。");
    }
    if (!response.ok) throw new Error(payload.error || "保存设计资产失败");
    setDesignSystem(payload.design || nextDesign);
    setDesignFiles(payload.files || null);
    setSaveStatus("saved");
    return payload.design as FlameDesignSystem;
  };

  useEffect(() => {
    if (!reactionPreview) {
      setReactionProgress(0);
      return;
    }

    let frame = 0;
    let pausedAt: number | null = null;
    const tick = (timestamp: number) => {
      if (isPaused) {
        pausedAt = timestamp;
        frame = requestAnimationFrame(tick);
        return;
      }

      if (pausedAt !== null) {
        reactionPreview.startedAt += timestamp - pausedAt;
        pausedAt = null;
      }

      const nextProgress = Math.min((timestamp - reactionPreview.startedAt) / reactionPreview.durationMs, 1);
      setReactionProgress(nextProgress);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPaused, reactionPreview]);

  // Sync parameters when switching presets
  const handleSelectPreset = (preset: FlamePreset) => {
    setActivePreset(preset);
    localStorage.setItem(scopedStorageKey("flame_active_preset_id"), preset.id);
    const savedParams = getSavedParams(preset.id, preset.parameters);
    setCustomParams(savedParams);
    const savedCode = getSavedShader(preset.id, preset.shaderCode);
    setCurrentShaderCode(savedCode);
    setCompileError(null);
    setSelectedStateId(null);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
  };

  // Adjust singular parameter
  const handleParamChange = (key: keyof FlamePreset["parameters"], val: any) => {
    const updated = {
      ...customParams,
      [key]: val,
    };
    setCustomParams(updated);
    saveParams(activePreset.id, updated);

    if (activeTab === "states" && selectedStateId) {
      updateDesignSystem((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        states: current.states.map((state) =>
          state.id === selectedStateId ? updateStateFromParams(state, updated, activePreset.id) : state,
        ),
      }));
    }

    if (activeTab === "palette" && editingPaletteId) {
      updateDesignSystem((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        palettes: current.palettes.map((palette) =>
          palette.id === editingPaletteId ? updatePaletteFromParams(palette, updated, activePreset.id) : palette,
        ),
      }));
    }

    if (activeTab === "synastry" && selectedReactionId) {
      updateDesignSystem((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        reactions: current.reactions.map((reaction) =>
          reaction.id === selectedReactionId ? updateReactionFromParams(reaction, updated) : reaction,
        ),
      }));
    }
  };

  // GLSL Shader source edit handler
  const handleShaderCodeChange = (newCode: string) => {
    if (SHADER_PRESET_IDS.has(activePreset.id)) {
      return;
    }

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
      const savedDict = localStorage.getItem(scopedStorageKey("flame_custom_params_dict"));
      if (savedDict) {
        const dict = JSON.parse(savedDict);
        delete dict[activePreset.id];
        localStorage.setItem(scopedStorageKey("flame_custom_params_dict"), JSON.stringify(dict));
      }
    } catch (e) {
      console.error(e);
    }
    setSelectedStateId(null);
  };

  const handleApplyFlameState = (state: FlameState) => {
    const updated = applyFlameState(customParams, state, activePreset.id);
    setCustomParams(updated);
    saveParams(activePreset.id, updated);
    setSelectedStateId(state.id);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
  };

  const handleApplyPalette = (palette: FlamePalette, openEditor = false) => {
    const updated = applyFlamePalette(customParams, palette, activePreset.id);
    setCustomParams(updated);
    saveParams(activePreset.id, updated);
    setSelectedPaletteId(palette.id);
    setEditingPaletteId(openEditor ? palette.id : null);
    setSelectedStateId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
  };

  const handleCreateCustomPalette = () => {
    const id = `custom_${Date.now()}`;
    const motion = {
      speed: customParams.speed,
      turbulence: customParams.turbulence,
      wind: customParams.wind,
      scale: customParams.scale,
      intensity: customParams.intensity,
    };
    const customPalette: FlamePalette = {
      id,
      name: "自定义焰色",
      role: "本命焰色",
      inner: customParams.colorInner,
      outer: customParams.colorOuter,
      colors: {
        core: customParams.colorInner,
        body: customParams.colorInner,
        edge: customParams.colorOuter,
        glow: customParams.colorInner,
      },
      motion,
      shaderMotion: makeShaderMotionMap(motion, activePreset.id),
      meaning: "设计师新建的焰色资产，可继续调色与调参。",
      designNotes: "从当前画布参数创建。",
    };

    updateDesignSystem((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      palettes: [customPalette, ...current.palettes],
    }));
    setSelectedPaletteId(id);
    setEditingPaletteId(id);
    setSelectedStateId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
  };

  const handlePaletteMetaChange = (
    key: "name" | "role" | "meaning" | "designNotes",
    value: string,
  ) => {
    if (!editingPaletteId) return;

    updateDesignSystem((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      palettes: current.palettes.map((palette) =>
        palette.id === editingPaletteId
          ? { ...palette, [key]: key === "role" ? value as FlamePaletteRole : value }
          : palette,
      ),
    }));
    setPaletteSaveNotice(false);
  };

  const handlePaletteZodiacChange = (value: string) => {
    if (!editingPaletteId) return;

    const zodiac = ZODIAC_SIGNS.find((sign) => sign.name === value);

    updateDesignSystem((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      palettes: current.palettes.map((palette) =>
        palette.id === editingPaletteId
          ? {
              ...palette,
              zodiacSign: zodiac?.name,
              zodiacAbbr: zodiac?.abbr,
              zodiacOrder: zodiac?.order,
            }
          : palette,
      ),
    }));
    setPaletteSaveNotice(false);
  };

  const handleSaveSelectedPalette = async () => {
    if (!editingPaletteId) return;
    const nextDesign: FlameDesignSystem = {
      ...designSystem,
      updatedAt: new Date().toISOString(),
      palettes: designSystem.palettes.map((palette) =>
        palette.id === editingPaletteId ? updatePaletteFromParams(palette, customParams, activePreset.id) : palette,
      ),
    };

    try {
      await saveDesignSystemNow(nextDesign);
      setPaletteSaveNotice(true);
      window.setTimeout(() => {
        setPaletteSaveNotice(false);
        setEditingPaletteId(null);
      }, 700);
    } catch (error: any) {
      console.error("Failed to save selected palette:", error);
      setSaveError(error.message || "保存焰色失败");
      setSaveStatus("error");
    }
  };

  const handleDeleteSelectedPalette = async () => {
    if (!editingPaletteId || !editingPaletteId.startsWith("custom_")) return;

    const nextDesign: FlameDesignSystem = {
      ...designSystem,
      updatedAt: new Date().toISOString(),
      palettes: designSystem.palettes.filter((palette) => palette.id !== editingPaletteId),
    };

    try {
      const deletedPaletteId = editingPaletteId;
      await saveDesignSystemNow(nextDesign);
      if (selectedPaletteId === deletedPaletteId) setSelectedPaletteId(null);
      setEditingPaletteId(null);
      setPaletteSaveNotice(false);
    } catch (error: any) {
      console.error("Failed to delete selected palette:", error);
      setSaveError(error.message || "删除焰色失败");
      setSaveStatus("error");
    }
  };

  const handleApplyReaction = (reaction: FlameReaction) => {
    const updated = applyFlameReaction(reaction);
    const synastryPreset = FLAME_PRESETS.find((p) => p.id === "synastry_resonance") || FLAME_PRESETS[0];
    setActivePreset(synastryPreset);
    localStorage.setItem(scopedStorageKey("flame_active_preset_id"), synastryPreset.id);
    setCustomParams(updated);
    setCurrentShaderCode(synastryPreset.shaderCode);
    saveParams(synastryPreset.id, updated);
    saveShader(synastryPreset.id, synastryPreset.shaderCode);
    setSelectedReactionId(reaction.id);
    setSelectedStateId(null);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setReactionPreview({
      userParams: makeFlameParams("#ffe600", "#ff3300", { speed: 1.1, turbulence: 0.75, wind: -0.12, scale: 0.95, intensity: 1.15 }),
      partnerParams: makeFlameParams(reaction.colors.body, reaction.colors.edge, { speed: 1, turbulence: 0.85, wind: 0.12, scale: 0.95, intensity: 1.1 }),
      resultParams: updated,
      result: {
        title: `${reaction.name} · ${reaction.resultName}`,
        score: Number(reaction.scoreRange.split("-")[1]) || 88,
        intensity: reaction.name as ReactionResult["intensity"],
        innerColor: reaction.colors.core,
        outerColor: reaction.colors.edge,
        userFlame: {
          element: "fire",
          flameName: "你的本命焰",
          detail: "设计预览源焰",
          innerColor: "#ffe600",
          outerColor: "#ff3300",
        },
        partnerFlame: {
          element: "water",
          flameName: "对方本命焰",
          detail: reaction.inputHint,
          innerColor: reaction.colors.body,
          outerColor: reaction.colors.edge,
        },
        description: reaction.productMeaning,
        attraction: reaction.interpretation.attraction,
        conflict: reaction.interpretation.conflict,
        advice: reaction.interpretation.advice,
      },
      startedAt: performance.now(),
      durationMs: 4200,
    });
    setReactionProgress(0);
  };

  const handleCopyDesignRecipe = async () => {
    const recipe = {
      productLayer: CATEGORY_LABELS[activePreset.category],
      presetId: activePreset.id,
      presetName: activePreset.name,
      flameState: designSystem.states.find((state) => state.id === selectedStateId)?.name || "自定义",
      flamePalette: designSystem.palettes.find((palette) => palette.id === selectedPaletteId)?.name || "自定义",
      flameReaction: designSystem.reactions.find((reaction) => reaction.id === selectedReactionId)?.resultName || "自定义",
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

  // Relationship Fusion handler
  const handleSynastryFuse = (result: ReactionResult) => {
    const reactionIdByIntensity: Record<ReactionResult["intensity"], FlameReaction["id"]> = {
      融合: "fusion",
      共振: "resonance",
      蒸发: "evaporation",
      点燃: "ignition",
      灼伤: "scorch",
      净化: "purification",
    };
    const designedReaction = designSystem.reactions.find((reaction) => reaction.id === reactionIdByIntensity[result.intensity]);
    if (designedReaction) {
      const synastryPreset = FLAME_PRESETS.find((p) => p.id === "synastry_resonance") || FLAME_PRESETS[0];
      const designedParams = applyFlameReaction(designedReaction);
      setActivePreset(synastryPreset);
      localStorage.setItem(scopedStorageKey("flame_active_preset_id"), synastryPreset.id);
      setCustomParams(designedParams);
      setCurrentShaderCode(synastryPreset.shaderCode);
      saveParams(synastryPreset.id, designedParams);
      saveShader(synastryPreset.id, synastryPreset.shaderCode);
      setSelectedReactionId(designedReaction.id);
      setSelectedStateId(null);
      setSelectedPaletteId(null);
      setEditingPaletteId(null);
      setReactionPreview({
        userParams: makeFlameParams(result.userFlame.innerColor, result.userFlame.outerColor, { speed: 1.08, turbulence: 0.75, wind: -0.14, scale: 0.95, intensity: 1.15 }),
        partnerParams: makeFlameParams(result.partnerFlame.innerColor, result.partnerFlame.outerColor, { speed: 1.02, turbulence: 0.8, wind: 0.14, scale: 0.95, intensity: 1.12 }),
        resultParams: designedParams,
        result,
        startedAt: performance.now(),
        durationMs: 4200,
      });
      setReactionProgress(0);
      return;
    }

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
    localStorage.setItem(scopedStorageKey("flame_active_preset_id"), "synastry_resonance");
    setCustomParams(synastryParams);
    setCurrentShaderCode(synastryPreset.shaderCode);
    setSelectedStateId(null);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setReactionPreview({
      userParams: makeFlameParams(result.userFlame.innerColor, result.userFlame.outerColor, { speed: 1.08, turbulence: 0.75, wind: -0.14, scale: 0.95, intensity: 1.15 }),
      partnerParams: makeFlameParams(result.partnerFlame.innerColor, result.partnerFlame.outerColor, { speed: 1.02, turbulence: 0.8, wind: 0.14, scale: 0.95, intensity: 1.12 }),
      resultParams: synastryParams,
      result,
      startedAt: performance.now(),
      durationMs: 4200,
    });
    setReactionProgress(0);
  };

  const flameStates = designSystem.states.length ? designSystem.states : FLAME_STATES;
  const flamePalettes = designSystem.palettes.length ? designSystem.palettes : FLAME_PALETTES;
  const flameReactions = designSystem.reactions.length ? designSystem.reactions : FLAME_REACTIONS;
  const editingPalette = flamePalettes.find((palette) => palette.id === editingPaletteId) || null;
  const natalShaderCode = FLAME_PRESETS[0].shaderCode;
  const reactionShaderCode = FLAME_PRESETS.find((preset) => preset.id === "synastry_resonance")?.shaderCode || currentShaderCode;
  const activeRenderPasses = currentShaderCode === activePreset.shaderCode ? activePreset.renderPasses : undefined;
  const activeCommonCode = currentShaderCode === activePreset.shaderCode ? activePreset.commonCode : undefined;
  const isShaderPrototypePreview = activeTab === "shader" && SHADER_PRESET_IDS.has(activePreset.id);
  const previewParams = isShaderPrototypePreview ? activePreset.parameters : customParams;
  const leftOpacity = reactionPreview ? Math.max(0.18, 1 - reactionProgress * 0.55) : 1;
  const rightOpacity = reactionPreview ? Math.max(0.18, 1 - reactionProgress * 0.55) : 1;
  const resultOpacity = reactionPreview ? Math.max(0, (reactionProgress - 0.28) / 0.72) : 0;
  const mergeOffset = Math.round((1 - reactionProgress) * 24);
  const handleSidebarResizeStart = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const handleMouseMove = (moveEvent: MouseEvent) => {
      const nextWidth = Math.min(Math.max(window.innerWidth - moveEvent.clientX, 320), 720);
      setSidebarWidth(nextWidth);
    };
    const handleMouseUp = () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };
  const replayReaction = () => {
    setReactionPreview((current) => current ? { ...current, startedAt: performance.now() } : current);
    setReactionProgress(0);
    setIsPaused(false);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Failed to log out:", error);
    }

    localStorage.removeItem(ACTIVE_USER_ID_KEY);
    setAuthUser(null);
    setAuthStatus("anonymous");
    setDesignSystem(DEFAULT_FLAME_DESIGN_SYSTEM);
    setDesignFiles(null);
    setSaveStatus("idle");
    setSaveError(null);
    setSelectedStateId(null);
    setSelectedPaletteId(null);
    setEditingPaletteId(null);
    setSelectedReactionId(null);
    setReactionPreview(null);
  };

  if (authStatus === "loading") {
    return (
      <div className="w-screen h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-wider text-slate-500">
          <Flame className="w-5 h-5 text-orange-400 animate-pulse" />
          正在读取登录状态
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="w-screen h-screen flex overflow-hidden bg-slate-950 font-sans text-slate-200 select-none relative">
      {/* Main WebGL canvas workspace */}
      <div className="flex-1 h-full relative flex flex-col min-w-0">
        {reactionPreview ? (
          <div className="relative w-full h-full overflow-hidden bg-slate-950">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,80,0,0.06)_0%,transparent_70%)] pointer-events-none" />
            <div
              className="absolute inset-0 transition-transform duration-100 ease-linear"
              style={{
                opacity: leftOpacity,
                transform: `translateX(-${mergeOffset}%) scale(${0.86 + reactionProgress * 0.08})`,
              }}
            >
              <ShaderCanvas
                shaderCode={natalShaderCode}
                parameters={reactionPreview.userParams}
                paused={isPaused}
                transparent
                timeOffset={0}
                className="mix-blend-screen"
                onFpsChange={setFps}
              />
            </div>
            <div
              className="absolute inset-0 transition-transform duration-100 ease-linear"
              style={{
                opacity: rightOpacity,
                transform: `translateX(${mergeOffset}%) scale(${0.86 + reactionProgress * 0.08})`,
              }}
            >
              <ShaderCanvas
                shaderCode={natalShaderCode}
                parameters={reactionPreview.partnerParams}
                paused={isPaused}
                transparent
                timeOffset={0.85}
                className="mix-blend-screen"
              />
            </div>
            <div
              className="absolute inset-0 transition-opacity duration-100 ease-linear"
              style={{
                opacity: resultOpacity,
                transform: `scale(${0.72 + reactionProgress * 0.28})`,
              }}
            >
              <ShaderCanvas
                shaderCode={reactionShaderCode}
                parameters={reactionPreview.resultParams}
                paused={isPaused}
                transparent
                timeOffset={1.7}
                className="mix-blend-screen"
              />
            </div>
          </div>
        ) : (
          <ShaderCanvas
            shaderCode={currentShaderCode}
            commonCode={activeCommonCode}
            renderPasses={activeRenderPasses}
            parameters={previewParams}
            paused={isPaused}
            onFpsChange={setFps}
            onCompileError={setCompileError}
            onCompileSuccess={() => setCompileError(null)}
          />
        )}

        {/* Ambient Top floating header overlay */}
        <div className="absolute top-0 left-0 right-0 p-6 flex items-center justify-between pointer-events-none z-10 select-none">
          <div className="flex items-center gap-3 bg-slate-950/40 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-900 pointer-events-auto">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center animate-spin-slow">
              <Flame className="w-5 h-5 text-slate-100" />
            </div>
            <div>
              <h1 className="font-display text-sm font-bold tracking-tight text-slate-100 flex items-center gap-1.5">
                人生焰火设计台
              </h1>
              <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                Life Flame Shader System · WebGL Live Preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="px-3 py-1.5 bg-slate-950/50 backdrop-blur-md border border-slate-900 rounded-xl flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <UserRound className="w-3.5 h-3.5 text-orange-300" />
              <span className="max-w-32 truncate">{authUser.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="w-6 h-6 rounded-md bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-100 flex items-center justify-center cursor-pointer"
                title="退出登录"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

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
        <div className="absolute bottom-6 left-6 flex items-center gap-2 bg-slate-950/50 backdrop-blur-md border border-slate-900 px-2.5 py-1.5 rounded-lg pointer-events-auto z-10 text-[10px] font-mono text-slate-400">
          <button
            type="button"
            onClick={() => setIsPaused((current) => !current)}
            className="w-7 h-7 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            title={isPaused ? "播放" : "暂停"}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <div className={`w-1.5 h-1.5 rounded-full ${isPaused ? "bg-amber-400" : "bg-emerald-500 animate-pulse"}`} />
          <span>{isPaused ? "PAUSED" : "PLAYING"}</span>
          <span className="text-slate-600">|</span>
          <span>{fps || "--"} FPS</span>
          {reactionPreview && (
            <>
              <span className="text-slate-600">|</span>
              <span>MERGE {Math.round(reactionProgress * 100)}%</span>
              <button
                type="button"
                onClick={replayReaction}
                className="w-7 h-7 rounded-md bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                title="重新播放合盘过程"
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Control panel Sidebar on the right */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="control-sidebar"
            initial={{ opacity: 0, x: sidebarWidth }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: sidebarWidth }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="h-full border-l border-slate-900 bg-slate-950/95 backdrop-blur-lg flex flex-col relative z-20 shrink-0 select-none shadow-2xl"
            style={{ width: sidebarWidth }}
          >
            <div
              onMouseDown={handleSidebarResizeStart}
              className="absolute top-0 -left-1.5 h-full w-3 cursor-col-resize z-30 group"
              title="拖拽调整面板宽度"
            >
              <div className="mx-auto h-full w-px bg-slate-800 group-hover:bg-orange-500/70 transition-colors" />
            </div>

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
                    设计资产工作台
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1 font-sans">
                    调整焰色、状态和合盘反应，保存为设计师个人资产。
                  </p>
                </div>
                <span className="shrink-0 px-2 py-1 rounded-md bg-slate-900 text-[10px] font-mono text-orange-300 border border-slate-800">
                  Design
                </span>
              </div>
              <div className="mt-4 p-3 bg-slate-900/30 border border-slate-900 rounded-xl">
                <p className="text-[10px] font-mono text-slate-500 uppercase mb-1">预览画布</p>
                <p className="text-sm font-semibold text-slate-100">
                  {reactionPreview ? "合盘反应过程预览" : "基础火焰 Shader 预览"}
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                  用来即时观察当前焰色、状态和反应参数，不代表某个真实用户的测试结果。
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <FlameSwatch core={previewParams.colorInner} edge={previewParams.colorOuter} />
                  <span className="text-[10px] font-mono text-slate-500">
                    {selectedStateId ? flameStates.find((state) => state.id === selectedStateId)?.name : "自定义状态"}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-900 pt-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                    <Save className={`w-3 h-3 ${
                      saveStatus === "error" ? "text-rose-400" :
                      saveStatus === "saving" || saveStatus === "loading" ? "text-amber-400" :
                      "text-emerald-400"
                    }`} />
                    <span className={
                      saveStatus === "error" ? "text-rose-400" :
                      saveStatus === "saving" || saveStatus === "loading" ? "text-amber-400" :
                      "text-emerald-400"
                    }>
                      {saveStatus === "loading" ? "读取设计文件" :
                       saveStatus === "saving" ? "自动保存中" :
                       saveStatus === "error" ? "保存失败" : "已保存到文件"}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-600 truncate">
                    {designFiles?.tokens || "design/flames/life-flame.tokens.json"}
                  </span>
                </div>
                {saveError && (
                  <p className="mt-2 text-[10px] text-rose-400 leading-relaxed">{saveError}</p>
                )}
              </div>
            </div>

            {/* Tab navigation headers */}
            <div className="px-4 py-2 border-b border-slate-900/60 bg-slate-950 grid grid-cols-5 gap-1">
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
              {activeTab === "shader" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-orange-500" />
                      Shader 选项
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      这里是只读 Shader 原型库。后续在焰色、状态和合盘中调整的参数只会形成设计配方，不会写回或改变这里的原型。
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {SHADER_PRESETS.map((preset) => (
                      <div
                        key={preset.id}
                        className={`border rounded-xl transition-all hover:translate-x-1 duration-200 ${
                          activePreset.id === preset.id
                            ? "bg-orange-500/10 border-orange-500/40"
                            : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                        }`}
                      >
                        <button
                          id={`btn-shader-preset-${preset.id}`}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className="w-full p-3 text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <FlameSwatch core={preset.parameters.colorInner} edge={preset.parameters.colorOuter} />
                              <span className="font-semibold text-sm text-slate-200 truncate">{preset.name}</span>
                            </div>
                            <div className="flex flex-wrap justify-end gap-1 shrink-0 max-w-[46%]">
                              {(preset.techTags || [preset.technique || "GLSL"]).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md border border-slate-800 bg-slate-950/70 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wide text-slate-500"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{preset.description}</p>
                        </button>
                        <div className="px-3 pb-3 -mt-1 flex items-center justify-between gap-3">
                          <span className="text-[10px] font-mono text-slate-600 truncate">
                            {preset.nameEn}
                          </span>
                          {preset.sourceUrl ? (
                            <a
                              href={preset.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              title={preset.sourceLabel || "打开 Shadertoy 来源"}
                              aria-label={preset.sourceLabel || "打开 Shadertoy 来源"}
                              className="shrink-0 h-7 w-7 rounded-md border border-slate-800 bg-slate-950/70 text-orange-300 hover:text-orange-200 hover:border-orange-500/50 transition-colors inline-flex items-center justify-center"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="shrink-0 text-[10px] font-mono text-slate-500">
                              {preset.sourceLabel || "内部原型"}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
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
                    {flameStates.map((state) => (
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
                        {flameStates.find((state) => state.id === selectedStateId)?.visualGoal}
                      </p>
                      {selectedStateId && (
                        <div className="grid grid-cols-5 gap-1.5 mt-3">
                          {Object.entries(flameStates.find((state) => state.id === selectedStateId)?.modifier || {}).map(([label, value]) => (
                            <div key={label} className="bg-slate-950/70 border border-slate-900 rounded-md px-1.5 py-1 text-center">
                              <p className="text-[9px] uppercase text-slate-600 font-mono">{label}</p>
                              <p className="text-[10px] text-orange-300 font-mono">{value}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {selectedStateId ? (
                    <div className="space-y-4 bg-slate-900/30 p-4 border border-slate-900 rounded-xl">
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                          正在编辑
                        </span>
                        <p className="text-xs text-slate-300">
                          {flameStates.find((state) => state.id === selectedStateId)?.name} 状态参数
                        </p>
                      </div>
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
                  ) : (
                    <div className="p-4 bg-slate-900/20 border border-dashed border-slate-800 rounded-xl text-xs text-slate-500 leading-relaxed">
                      先选择上方一个今日状态，再调整它的速度、噪声、偏移、体积和亮度。未选择状态时，这里不会显示滑条，避免误改当前画布。
                    </div>
                  )}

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
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-orange-500" />
                        焰色系统
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        点击焰色卡片只预览效果；点击铅笔图标后再编辑名称、颜色与运动参数。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateCustomPalette}
                      className="shrink-0 px-2.5 py-1.5 bg-orange-500/10 border border-orange-500/30 text-orange-300 hover:text-orange-100 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      新建
                    </button>
                  </div>

                  {editingPaletteId ? (
                    <div className="space-y-4 bg-slate-900/30 p-4 border border-orange-500/20 rounded-xl">
                      <div className="space-y-3">
                        <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
                          <label className="block">
                            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                              焰色名称
                            </span>
                            <input
                              type="text"
                              value={editingPalette?.name || ""}
                              onChange={(event) => handlePaletteMetaChange("name", event.target.value)}
                              className="w-full py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                            />
                          </label>
                          <div className="flex items-center gap-2">
                            {editingPaletteId?.startsWith("custom_") && (
                              <button
                                type="button"
                                onClick={handleDeleteSelectedPalette}
                                className="h-9 w-9 bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:text-rose-100 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                                title="删除自定义焰色"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleSaveSelectedPalette}
                              className="h-9 px-3 bg-orange-500/10 border border-orange-500/30 text-orange-300 hover:text-orange-100 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              {paletteSaveNotice ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                              {paletteSaveNotice ? "已保存" : "保存"}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <label className="block">
                            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                              关联星座
                            </span>
                            <select
                              value={editingPalette?.zodiacSign || ""}
                              onChange={(event) => handlePaletteZodiacChange(event.target.value)}
                              className="w-full py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                            >
                              <option value="">未关联</option>
                              {ZODIAC_SIGNS.map((sign) => (
                                <option key={sign.name} value={sign.name}>
                                  {sign.name}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="block">
                            <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                              焰色类型
                            </span>
                            <select
                              value={editingPalette?.role || "本命焰色"}
                              onChange={(event) => handlePaletteMetaChange("role", event.target.value)}
                              className="w-full py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors"
                            >
                              <option value="本命焰色">本命焰色</option>
                              <option value="今日偏移">今日偏移</option>
                              <option value="关系反应">关系反应</option>
                            </select>
                          </label>
                        </div>

                        <label className="block">
                          <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                            产品语义
                          </span>
                          <textarea
                            value={editingPalette?.meaning || ""}
                            onChange={(event) => handlePaletteMetaChange("meaning", event.target.value)}
                            className="w-full h-16 py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors resize-none leading-relaxed"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">
                            色阶亮部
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
                            色阶边缘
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

                      {[
                        ["speed", "燃烧速度", customParams.speed, "0.1", "3.0"],
                        ["turbulence", "噪声流动", customParams.turbulence, "0.1", "3.0"],
                        ["wind", "焰体倾斜", customParams.wind, "-1.5", "1.5"],
                        ["scale", "体积", customParams.scale, "0.5", "2.5"],
                        ["intensity", "亮度", customParams.intensity, "0.5", "2.5"],
                      ].map(([key, label, value, min, max]) => (
                        <div key={key as string}>
                          <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                            <span className="text-slate-400 uppercase">{label as string}</span>
                            <span className="text-orange-400 font-bold">{(value as number).toFixed(1)}</span>
                          </div>
                          <input
                            id={`palette-slider-${key}`}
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

                      <label className="block">
                        <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">
                          设计备注
                        </span>
                        <textarea
                          value={editingPalette?.designNotes || ""}
                          onChange={(event) => handlePaletteMetaChange("designNotes", event.target.value)}
                          className="w-full h-16 py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-colors resize-none leading-relaxed"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-900/20 border border-dashed border-slate-800 rounded-xl text-xs text-slate-500 leading-relaxed">
                      点击下方焰色卡片会先套用到左侧画布预览；需要修改资产时，再点卡片右侧的铅笔图标。
                    </div>
                  )}

                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                      焰色库
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {flamePalettes.map((palette) => (
                        <div
                          key={palette.id}
                          className={`group relative border rounded-xl transition-all hover:translate-x-1 duration-200 ${
                            selectedPaletteId === palette.id
                              ? "bg-orange-500/10 border-orange-500/40"
                              : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                          }`}
                        >
                          <button
                            id={`btn-flame-palette-${palette.id}`}
                            type="button"
                            onClick={() => handleApplyPalette(palette)}
                            className="w-full p-3 pr-12 text-left cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <FlameSwatch core={palette.inner} edge={palette.outer} />
                                <span className="font-semibold text-sm text-slate-200 truncate">{palette.name}</span>
                              </div>
                              <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                {palette.zodiacSign ? `${palette.zodiacSign} · ` : ""}{palette.role}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{palette.meaning}</p>
                            <p className="text-[10px] text-slate-600 leading-relaxed mt-1">{palette.designNotes}</p>
                          </button>
                          <button
                            id={`btn-edit-flame-palette-${palette.id}`}
                            type="button"
                            onClick={() => handleApplyPalette(palette, true)}
                            className={`absolute right-3 top-3 h-8 w-8 rounded-lg border transition-colors flex items-center justify-center cursor-pointer ${
                              editingPaletteId === palette.id
                                ? "border-orange-500/50 bg-orange-500/15 text-orange-200"
                                : "border-slate-800 bg-slate-950/70 text-slate-500 hover:border-orange-500/40 hover:text-orange-200"
                            }`}
                            title={`编辑 ${palette.name}`}
                            aria-label={`编辑 ${palette.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "editor" && (
                <div className="h-full">
                  <EditorView
                    code={currentShaderCode}
                    onChange={handleShaderCodeChange}
                    compileError={compileError}
                    onReset={handleResetShader}
                    readOnly={SHADER_PRESET_IDS.has(activePreset.id)}
                    readOnlyReason="当前 Shader 来自只读原型库。请在焰色、状态或合盘里调整设计配方，避免把母版改成某个临时版本。"
                  />
                </div>
              )}

              {activeTab === "synastry" && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-pink-500" />
                        关系反应配方库
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        先定义融合、共振、蒸发、点燃、灼伤、净化六种视觉反应，再让合盘结果套用这些配方。
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-100/90">
                      <div className="flex items-start gap-2">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                        <p className="leading-relaxed">
                          合盘动效仍在施工中：当前只用于确认反应方向和参数手感，动画节奏、合并过程与性能表现都未必满足最终预期。
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {flameReactions.map((reaction) => (
                        <button
                          key={reaction.id}
                          id={`btn-reaction-recipe-${reaction.id}`}
                          type="button"
                          onClick={() => handleApplyReaction(reaction)}
                          className={`w-full p-3 border rounded-xl text-left transition-all hover:translate-x-1 duration-200 cursor-pointer ${
                            selectedReactionId === reaction.id
                              ? "bg-pink-500/10 border-pink-500/40"
                              : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <FlameSwatch core={reaction.colors.core} edge={reaction.colors.edge} />
                              <span className="font-semibold text-sm text-slate-200 truncate">{reaction.name} · {reaction.resultName}</span>
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 shrink-0">{reaction.scoreRange}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-2">{reaction.productMeaning}</p>
                          <p className="text-[10px] text-slate-600 leading-relaxed mt-1">{reaction.inputHint}</p>
                        </button>
                      ))}
                    </div>

                    {selectedReactionId && (
                      <div className="space-y-4 bg-slate-900/30 p-4 border border-slate-900 rounded-xl">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">
                              反应核心
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id="reaction-color-inner"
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
                              反应边缘
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id="reaction-color-outer"
                                type="color"
                                value={customParams.colorOuter}
                                onChange={(e) => handleParamChange("colorOuter", e.target.value)}
                                className="w-10 h-7 bg-transparent border-0 rounded cursor-pointer"
                              />
                              <span className="text-[10px] font-mono text-slate-400">{customParams.colorOuter}</span>
                            </div>
                          </div>
                        </div>

                        {[
                          ["speed", "反应速度", customParams.speed, "0.1", "3.0"],
                          ["turbulence", "交界噪声", customParams.turbulence, "0.1", "3.0"],
                          ["wind", "关系拉扯", customParams.wind, "-1.5", "1.5"],
                          ["scale", "融合体积", customParams.scale, "0.5", "2.5"],
                          ["intensity", "反应亮度", customParams.intensity, "0.5", "2.5"],
                        ].map(([key, label, value, min, max]) => (
                          <div key={key as string}>
                            <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                              <span className="text-slate-400 uppercase">{label as string}</span>
                              <span className="text-pink-300 font-bold">{(value as number).toFixed(1)}</span>
                            </div>
                            <input
                              id={`reaction-slider-${key}`}
                              type="range"
                              min={min as string}
                              max={max as string}
                              step="0.1"
                              value={value as number}
                              onChange={(e) => handleParamChange(key as keyof FlamePreset["parameters"], parseFloat(e.target.value))}
                              className="w-full accent-pink-500 h-1 bg-slate-950 rounded-lg cursor-pointer"
                            />
                          </div>
                        ))}

                        {flameReactions.find((reaction) => reaction.id === selectedReactionId) && (
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900">
                            {[
                              ["雾化", flameReactions.find((reaction) => reaction.id === selectedReactionId)?.reactionVisual.centerMist],
                              ["同步", flameReactions.find((reaction) => reaction.id === selectedReactionId)?.reactionVisual.pulseSync],
                              ["冲突温度", flameReactions.find((reaction) => reaction.id === selectedReactionId)?.reactionVisual.heatConflict],
                            ].map(([label, value]) => (
                              <div key={label as string} className="bg-slate-950/70 border border-slate-900 rounded-md px-2 py-1.5 text-center">
                                <p className="text-[9px] text-slate-600 font-mono">{label as string}</p>
                                <p className="text-[11px] text-pink-300 font-mono">{Number(value || 0).toFixed(2)}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-900 pt-5">
                    <ReactionLab
                      userElement={null}
                      userName="设计预览源焰"
                      onFuse={handleSynastryFuse}
                      onReset={() => {
                        setReactionPreview(null);
                        setSelectedReactionId(null);
                      }}
                    />
                  </div>
                </div>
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
