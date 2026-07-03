import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, Sparkles, Calendar, User, Compass, ArrowRight, RefreshCw } from "lucide-react";
import { calculateBirthFlame, AstroResult } from "../utils/astrology";

interface OnboardingProps {
  onComplete: (result: AstroResult & { name: string; birthDate: string; birthTime: string; birthPlace: string }) => void;
  onSkip: () => void;
}

export default function Onboarding({ onComplete, onSkip }: OnboardingProps) {
  const [step, setStep] = useState<"welcome" | "form" | "result">("welcome");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("1998-05-20");
  const [birthTime, setBirthTime] = useState("12:00");
  const [birthPlace, setBirthPlace] = useState("上海");
  const [result, setResult] = useState<AstroResult | null>(null);

  const handleCalculate = () => {
    if (!name.trim()) return;
    const res = calculateBirthFlame(name, birthDate, birthTime);
    setResult(res);
    setStep("result");
  };

  const handleFinish = () => {
    if (result) {
      onComplete({
        ...result,
        name,
        birthDate,
        birthTime,
        birthPlace,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 font-sans select-none overflow-y-auto">
      <div className="absolute inset-0 bg-radial from-orange-500/10 via-transparent to-black/80 pointer-events-none" />

      <AnimatePresence mode="wait">
        {step === "welcome" && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full max-w-lg bg-slate-950 border border-slate-800 rounded-3xl p-8 text-center shadow-[0_0_50px_rgba(255,80,0,0.1)] relative overflow-hidden"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-orange-500/20 rounded-full filter blur-3xl pointer-events-none" />

            <div className="flex justify-center mb-6">
              <motion.div
                animate={{
                  scale: [1, 1.08, 1],
                  filter: [
                    "drop-shadow(0 0 10px rgba(239, 68, 68, 0.4))",
                    "drop-shadow(0 0 25px rgba(249, 115, 22, 0.6))",
                    "drop-shadow(0 0 10px rgba(239, 68, 68, 0.4))",
                  ],
                }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="bg-orange-500/10 p-5 rounded-full border border-orange-500/30"
              >
                <Flame className="w-12 h-12 text-orange-500" />
              </motion.div>
            </div>

            <h1 className="font-display text-3xl font-bold text-slate-100 tracking-tight mb-3">
              点亮生命之焰
            </h1>
            <p className="text-sm font-mono text-orange-400 tracking-wider uppercase mb-6">
              Life Flame Shader Lab
            </p>

            <p className="text-slate-400 text-sm leading-relaxed mb-8 font-sans">
              每个人出生时，星体排列都会交织出一团独特的「本命焰」。
              它并非一成不变的星座标签，而是你生命能量的动态色彩表达。
              在这里，我们将用 <b>WebGL 着色器</b> 实时渲染出属于你的火焰，并带你探索不同的燃烧状态。
            </p>

            <div className="space-y-3">
              <button
                id="btn-onboarding-start"
                onClick={() => setStep("form")}
                className="w-full py-3 px-6 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-medium rounded-xl transition duration-200 shadow-lg shadow-orange-950/40 flex items-center justify-center gap-2 cursor-pointer group"
              >
                测试我的本命焰色
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                id="btn-onboarding-skip"
                onClick={onSkip}
                className="w-full py-2.5 px-6 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-sm font-medium rounded-xl transition duration-200 cursor-pointer"
              >
                跳过测试，直接进入实验室
              </button>
            </div>
          </motion.div>
        )}

        {step === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-[0_0_50px_rgba(255,80,0,0.1)]"
          >
            <h2 className="font-display text-2xl font-bold text-slate-100 mb-2 flex items-center gap-2">
              <Compass className="w-6 h-6 text-orange-500 animate-spin-slow" />
              星盘能量核对
            </h2>
            <p className="text-slate-400 text-xs mb-6 font-sans">
              请输入您的出生星盘基本信息，用于对齐您的主星元素，定制生成 WebGL 焰色参数。
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  您的姓名 / 昵称
                </label>
                <input
                  id="onboarding-input-name"
                  type="text"
                  placeholder="例如: 观星者"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-orange-500 transition-colors placeholder:text-slate-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    出生日期
                  </label>
                  <input
                    id="onboarding-input-date"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5 flex items-center gap-1">
                    <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    出生时间
                  </label>
                  <input
                    id="onboarding-input-time"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1.5">
                  出生地点
                </label>
                <input
                  id="onboarding-input-place"
                  type="text"
                  placeholder="例如: 北京 / 上海"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-sm focus:outline-none focus:border-orange-500 transition-colors placeholder:text-slate-600"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  id="btn-onboarding-back"
                  onClick={() => setStep("welcome")}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 text-sm font-medium rounded-lg transition duration-200 cursor-pointer"
                >
                  返回
                </button>
                <button
                  id="btn-onboarding-submit"
                  onClick={handleCalculate}
                  disabled={!name.trim()}
                  className="flex-1 py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  唤醒并点亮
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === "result" && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full max-w-lg bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-[0_0_60px_rgba(255,100,0,0.15)] relative"
          >
            {/* Highlight based on element color */}
            <div
              className={`absolute top-0 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full filter blur-3xl pointer-events-none opacity-40`}
              style={{
                backgroundColor: result.element === "fire" ? "#ff4500" :
                                 result.element === "water" ? "#00ffff" :
                                 result.element === "air" ? "#e666ff" : "#ffd700"
              }}
            />

            <div className="flex items-center justify-between mb-6 border-b border-slate-900 pb-4">
              <div>
                <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">本命焰色契约书</p>
                <h3 className="font-display text-xl font-bold text-slate-200">
                  {name} · 生命原焰
                </h3>
              </div>
              <div className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-full flex items-center gap-1">
                <div
                  className="w-2.5 h-2.5 rounded-full animate-pulse"
                  style={{ backgroundColor: result.innerColor }}
                />
                <span className="text-xs font-mono text-slate-300 capitalize">{result.element} 象元素</span>
              </div>
            </div>

            <div className="text-center mb-6 bg-slate-900/40 border border-slate-900/60 p-5 rounded-2xl relative overflow-hidden">
              <span className="text-xs font-mono text-slate-400 block mb-1">【 唤醒的焰色形态 】</span>
              <h4 className="font-display text-2xl font-black tracking-tight" style={{ color: result.innerColor }}>
                {result.flameName}
              </h4>
              <p className="text-slate-300 text-xs leading-relaxed mt-3 px-2 font-sans">
                {result.flameDesc}
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <span className="text-xs font-mono text-slate-400 block mb-1.5">【 星盘特征密码 】</span>
                <div className="flex flex-wrap gap-2">
                  {result.keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-mono py-1 px-2.5 bg-slate-900 border border-slate-800 rounded-md text-slate-300"
                    >
                      #{kw}
                    </span>
                  ))}
                  <span className="text-[11px] font-mono py-1 px-2.5 bg-slate-900 border border-slate-800 rounded-md text-orange-400">
                    #星座 {result.zodiac}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs font-mono text-slate-400 block mb-1">【 燃烧原理解读 】</span>
                <p className="text-slate-400 text-xs leading-relaxed font-sans">
                  {result.explanation}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-5">
              <button
                id="btn-onboarding-finish"
                onClick={handleFinish}
                className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-medium text-sm rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                进入实验室，点亮我的火焰
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
