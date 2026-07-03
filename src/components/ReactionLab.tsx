import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, RefreshCw, Sparkles, User, Calendar, AlertCircle } from "lucide-react";
import { calculateReaction, getZodiacAndElement, ReactionResult } from "../utils/astrology";

interface ReactionLabProps {
  userElement: "fire" | "earth" | "air" | "water" | null;
  userName: string;
  onFuse: (result: ReactionResult) => void;
}

export default function ReactionLab({ userElement, userName, onFuse }: ReactionLabProps) {
  const [partnerName, setPartnerName] = useState("");
  const [partnerDate, setPartnerDate] = useState("1998-10-15");
  const [relationType, setRelationType] = useState<"love" | "friend" | "work">("love");
  const [isFusing, setIsFusing] = useState(false);
  const [result, setResult] = useState<ReactionResult | null>(null);

  const handleFuse = () => {
    if (!partnerName.trim()) return;
    setIsFusing(true);

    setTimeout(() => {
      // Calculate zodiac and element of partner
      const { element: partnerEl } = getZodiacAndElement(partnerDate);
      const userEl = userElement || "fire"; // Default to fire if skipped onboarding

      const res = calculateReaction(userEl, partnerEl);
      setResult(res);
      setIsFusing(false);
      onFuse(res);
    }, 1500); // 1.5s dramatic delay
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-pink-500 animate-pulse" />
          关系焰色反应 (Synastry Flame Lab)
        </h3>
        <p className="text-xs text-slate-400 font-sans leading-relaxed">
          将两颗灵魂的本命能量投入熔炉，产生动态的物理融合反应。计算你们相遇后的<b>火焰结合比、冲突温度与共燃契合度</b>。
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!result && !isFusing && (
          <motion.div
            key="input-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className="space-y-3 bg-slate-900/30 p-4 rounded-xl border border-slate-900">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1 flex items-center gap-1">
                  <User className="w-3 h-3 text-slate-500" />
                  对方昵称 / 姓名
                </label>
                <input
                  id="partner-name-input"
                  type="text"
                  placeholder="例如: 织梦者"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-pink-500 transition-colors placeholder:text-slate-700"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  对方出生日期
                </label>
                <input
                  id="partner-date-input"
                  type="date"
                  value={partnerDate}
                  onChange={(e) => setPartnerDate(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-xs focus:outline-none focus:border-pink-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1.5">
                  引力磁场类型
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["love", "friend", "work"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setRelationType(type)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] border font-medium transition-all cursor-pointer text-center ${
                        relationType === type
                          ? "bg-pink-500/10 border-pink-500/40 text-pink-400"
                          : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {type === "love" ? "心动爱情" : type === "friend" ? "知己友情" : "合作共赢"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              id="btn-partner-fuse"
              type="button"
              onClick={handleFuse}
              disabled={!partnerName.trim()}
              className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 disabled:from-slate-850 disabled:to-slate-850 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl transition duration-200 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              融合两团生命火焰
            </button>
          </motion.div>
        )}

        {isFusing && (
          <motion.div
            key="fusing-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-6 bg-slate-900/40 border border-pink-500/10 rounded-2xl text-center space-y-4"
          >
            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 bg-pink-500/20 rounded-full animate-ping" />
              <div className="absolute inset-2 bg-purple-500/20 rounded-full animate-pulse" />
              <div className="relative w-12 h-12 bg-slate-950 border border-pink-500/30 rounded-full flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-pink-500 animate-spin" />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-mono text-pink-400 uppercase tracking-widest">能量核融合中...</p>
              <p className="text-[10px] text-slate-500">
                正在叠加 {userName || "观星者"} 的 {userElement || "火"} 象元素与 {partnerName} 的星盘内核...
              </p>
            </div>
          </motion.div>
        )}

        {result && !isFusing && (
          <motion.div
            key="reaction-result"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="bg-slate-900/40 border border-slate-800 p-4 rounded-xl space-y-4 relative"
          >
            {/* Color accent bar */}
            <div
              className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
              style={{ backgroundColor: result.innerColor }}
            />

            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-mono text-pink-400 uppercase tracking-wider block">【 焰色物理反应 】</span>
                <h4 className="font-display text-base font-bold text-slate-100 mt-0.5">
                  {result.title}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-[11px] font-mono text-pink-300">
                契合度 {result.score}%
              </div>
            </div>

            <div className="p-3 bg-slate-950/60 rounded-lg text-xs leading-relaxed text-slate-300 border border-slate-900">
              {result.description}
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase block">【 长期共燃建议 】</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {result.tips}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-900 flex gap-2">
              <button
                id="btn-reaction-reset"
                onClick={() => setResult(null)}
                className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-300 text-[11px] font-medium rounded-lg transition-colors cursor-pointer text-center"
              >
                再次测试
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
