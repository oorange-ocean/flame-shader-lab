import React, { useState } from "react";
import { motion } from "motion/react";
import { Wand2, Sparkles, AlertCircle, RefreshCw, HelpCircle } from "lucide-react";

interface AIForgeProps {
  onForge: (prompt: string) => Promise<void>;
  isLoading: boolean;
  explanation: string | null;
  error: string | null;
}

const SAMPLE_PROMPTS = [
  { label: "幽冥冰焰", prompt: "冷冽的浅蓝色冰晶鬼火，外围带有一丝黯淡的青色，燃烧频率低且稳定，带有冥界冷酷感。" },
  { label: "烈日超新星", prompt: "耀眼炽热的白矮星恒星火，极其不规则的白色极高温内核与刺眼的金黄色耀斑，爆发力十足。" },
  { label: "紫火毒瘴", prompt: "深紫色的地狱毒火，外表有绿色浓重的毒雾环绕盘旋，剧烈扭曲，呈现狂暴的暗能量场。" },
  { label: "霓虹极光", prompt: "粉红色、青色和亮黄色交织的极光火焰羽流，时间流速快，具有流线型优雅摆动的液体感。" },
];

export default function AIForge({ onForge, isLoading, explanation, error }: AIForgeProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onForge(prompt.trim());
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5 text-orange-500" />
          AI 焰色炼金术 (Gemini API)
        </h3>
        <p className="text-xs text-slate-400 font-sans leading-relaxed">
          告诉炼金术士您脑海中的火焰景象，Gemini 将为您重新编写 <b>WebGL 1.0 片元着色器</b> 代码并调校参数。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          id="ai-forge-prompt-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="例如: 带有翡翠绿外焰与紫晶内芯的奇幻星尘之火，形态微弱且在风中剧烈摇曳..."
          disabled={isLoading}
          className="w-full h-24 p-3 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 rounded-xl text-slate-200 text-xs focus:outline-none focus:border-orange-500 transition-all resize-none placeholder:text-slate-600 leading-normal"
        />

        <div className="flex justify-end">
          <button
            id="btn-ai-forge-submit"
            type="submit"
            disabled={isLoading || !prompt.trim()}
            className="px-4 py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-medium text-xs rounded-lg transition duration-200 shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                正在熔炼 GLSL 代码...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                熔炼火焰着色器
              </>
            )}
          </button>
        </div>
      </form>

      {/* Quick Prompts */}
      <div className="space-y-2">
        <span className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1">
          <HelpCircle className="w-3 h-3" /> 经典炼金配方 (点击快速填入)
        </span>
        <div className="grid grid-cols-2 gap-2">
          {SAMPLE_PROMPTS.map((item, idx) => (
            <button
              key={idx}
              id={`btn-sample-prompt-${idx}`}
              type="button"
              onClick={() => setPrompt(item.prompt)}
              className="py-1.5 px-2 bg-slate-900/40 hover:bg-slate-900/90 border border-slate-800/60 rounded-lg text-left text-[11px] text-slate-400 hover:text-orange-400 transition-colors truncate block cursor-pointer"
            >
              • {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Overlay/Box */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900/40 border border-orange-500/10 p-4 rounded-xl text-center space-y-3"
        >
          <div className="relative w-12 h-12 mx-auto">
            <div className="absolute inset-0 bg-orange-500/20 rounded-full animate-ping" />
            <div className="relative w-12 h-12 bg-slate-900 border border-orange-500/30 rounded-full flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-orange-500 animate-spin" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-mono text-orange-400">正在生成着色器数学逻辑...</p>
            <p className="text-[10px] text-slate-500">
              Gemini 正在利用噪声、数学函数与色彩矩阵来调配着色器算法。
            </p>
          </div>
        </motion.div>
      )}

      {error && (
        <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl flex gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-red-400 text-xs font-sans leading-normal">{error}</p>
        </div>
      )}

      {explanation && !isLoading && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-900/50 border border-slate-800 p-3.5 rounded-xl space-y-2"
        >
          <span className="text-[10px] font-mono text-amber-500 uppercase block tracking-wider">
            炼金术士的低语
          </span>
          <p className="text-xs text-slate-300 leading-relaxed font-sans italic">
            &ldquo;{explanation}&rdquo;
          </p>
        </motion.div>
      )}
    </div>
  );
}
