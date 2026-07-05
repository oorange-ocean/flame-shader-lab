import { useEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent as ReactMouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Flame,
  Save,
  Sliders,
  Pause,
  Play,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Pencil,
  Copy,
  CheckCircle,
  Palette,
  Heart,
  LogOut,
  UserRound,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import ShaderCanvas from "./components/ShaderCanvas";
import { FLAME_PRESETS, FlamePreset } from "./presets";
import {
  FLAME_PALETTES,
  FLAME_STATES,
  DEFAULT_FLAME_DESIGN_SYSTEM,
  ZODIAC_SIGNS,
  type FlameDesignSystem,
  type FlamePalette,
  type FlamePaletteRole,
  type FlameState,
  type FlameStateId,
  applyFlamePalette,
  applyFlameState,
  makeShaderMotionMap,
  updatePaletteFromParams,
  updateStateFromParams,
} from "./flameSystem";

const ACTIVE_USER_ID_KEY = "flame_active_user_id";
const SHADER_LIBRARY_IDS = new Set(["natal_red_gold", "procedural_candle_flame", "volumetric_core_column", "emberlight_single_pass", "sooty_smoke_plume", "glass_flame", "momentum_smoke"]);
const SYNASTRY_PROTOTYPE_IDS = new Set(["synastry_sdf_warp_collision"]);
const SHADER_PROTOTYPE_IDS = new Set([...SHADER_LIBRARY_IDS, ...SYNASTRY_PROTOTYPE_IDS]);

const scopedStorageKey = (key: string) => {
  const userId = localStorage.getItem(ACTIVE_USER_ID_KEY);
  return userId ? `${key}:${userId}` : key;
};

const normalizePaletteRole = (role: unknown): FlamePaletteRole => {
  if (role === "今日偏移") return "今日偏移";
  return "本命焰色";
};

const normalizeDesignSystem = (design?: Partial<FlameDesignSystem> | null): FlameDesignSystem => ({
  version: design?.version ?? DEFAULT_FLAME_DESIGN_SYSTEM.version,
  updatedAt: design?.updatedAt ?? DEFAULT_FLAME_DESIGN_SYSTEM.updatedAt,
  palettes: Array.isArray(design?.palettes)
    ? design.palettes.map((palette) => ({ ...palette, role: normalizePaletteRole(palette.role) }))
    : DEFAULT_FLAME_DESIGN_SYSTEM.palettes,
  states: Array.isArray(design?.states) ? design.states : DEFAULT_FLAME_DESIGN_SYSTEM.states,
});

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
  void presetId;
  return defaultShader;
};

const CATEGORY_LABELS: Record<FlamePreset["category"], string> = {
  natal: "焰色",
  transit: "状态",
  fantasy: "探索",
};

const SHADER_PRESET_IDS = SHADER_LIBRARY_IDS;
const SHADER_PRESETS = FLAME_PRESETS.filter((preset) => SHADER_PRESET_IDS.has(preset.id));
const SYNASTRY_PRESETS = FLAME_PRESETS.filter((preset) => SYNASTRY_PROTOTYPE_IDS.has(preset.id));
const DEFAULT_SHADER_PRESET = SHADER_PRESETS[0] || FLAME_PRESETS[0];

type SidebarTab = "shader" | "palette" | "states" | "synastry";

const SIDEBAR_TABS: Array<{ id: SidebarTab; label: string; Icon: LucideIcon }> = [
  { id: "shader", label: "Shader", Icon: Flame },
  { id: "palette", label: "焰色", Icon: Palette },
  { id: "states", label: "状态", Icon: Sliders },
  { id: "synastry", label: "合盘", Icon: Heart },
];

interface AuthUser {
  id: string;
  name: string;
  email: string;
}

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
  const [copiedExport, setCopiedExport] = useState(false);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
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
        setDesignSystem(normalizeDesignSystem(payload.design));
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
        setDesignSystem(normalizeDesignSystem(payload.design || nextDesign));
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
    const savedDesign = normalizeDesignSystem(payload.design || nextDesign);
    setDesignSystem(savedDesign);
    setDesignFiles(payload.files || null);
    setSaveStatus("saved");
    return savedDesign;
  };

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
  };

  const handleApplyPalette = (palette: FlamePalette, openEditor = false) => {
    const updated = applyFlamePalette(customParams, palette, activePreset.id);
    setCustomParams(updated);
    saveParams(activePreset.id, updated);
    setSelectedPaletteId(palette.id);
    setEditingPaletteId(openEditor ? palette.id : null);
    setSelectedStateId(null);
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

  const handleCopyDesignRecipe = async () => {
    const recipe = {
      productLayer: CATEGORY_LABELS[activePreset.category],
      presetId: activePreset.id,
      presetName: activePreset.name,
      flameState: designSystem.states.find((state) => state.id === selectedStateId)?.name || "自定义",
      flamePalette: designSystem.palettes.find((palette) => palette.id === selectedPaletteId)?.name || "自定义",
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

  const flameStates = designSystem.states.length ? designSystem.states : FLAME_STATES;
  const flamePalettes = designSystem.palettes.length ? designSystem.palettes : FLAME_PALETTES;
  const editingPalette = flamePalettes.find((palette) => palette.id === editingPaletteId) || null;
  const activeRenderPasses = currentShaderCode === activePreset.shaderCode ? activePreset.renderPasses : undefined;
  const activeCommonCode = currentShaderCode === activePreset.shaderCode ? activePreset.commonCode : undefined;
  const isReadOnlyPrototypePreview =
    (activeTab === "shader" || activeTab === "synastry") && SHADER_PROTOTYPE_IDS.has(activePreset.id);
  const previewParams = isReadOnlyPrototypePreview ? activePreset.parameters : customParams;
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
        <ShaderCanvas
          shaderCode={currentShaderCode}
          commonCode={activeCommonCode}
          renderPasses={activeRenderPasses}
          floatBuffers={activeRenderPasses ? activePreset.floatBuffers : undefined}
          parameters={previewParams}
          paused={isPaused}
          onFpsChange={setFps}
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
                    调整 Shader、焰色和状态，保存为设计师个人资产。
                  </p>
                </div>
                <span className="shrink-0 px-2 py-1 rounded-md bg-slate-900 text-[10px] font-mono text-orange-300 border border-slate-800">
                  Design
                </span>
              </div>
              <div className="mt-4 p-3 bg-slate-900/30 border border-slate-900 rounded-xl">
                <p className="text-[10px] font-mono text-slate-500 uppercase mb-1">预览画布</p>
                <p className="text-sm font-semibold text-slate-100">
                  基础火焰 Shader 预览
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                  用来即时观察当前 Shader、焰色和状态参数，不代表某个真实用户的测试结果。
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
            <div className="px-4 py-2 border-b border-slate-900/60 bg-slate-950 grid grid-cols-4 gap-1">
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
                      这里是只读 Shader 原型库。后续在焰色和状态中调整的参数只会形成设计配方，不会写回或改变这里的原型。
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

              {activeTab === "synastry" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-orange-500" />
                      合盘实验
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      这里先验证两团火焰靠近、牵引、接触和共燃的视觉机制。动画与性能仍是实验状态。
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {SYNASTRY_PRESETS.map((preset) => (
                      <div
                        key={preset.id}
                        className={`border rounded-xl transition-all hover:translate-x-1 duration-200 ${
                          activePreset.id === preset.id
                            ? "bg-orange-500/10 border-orange-500/40"
                            : "bg-slate-900/20 border-slate-900 hover:border-slate-800"
                        }`}
                      >
                        <button
                          id={`btn-synastry-preset-${preset.id}`}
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
                          <span className="shrink-0 text-[10px] font-mono text-slate-500">
                            内部实验
                          </span>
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
