import React, { useState, useEffect } from "react";
import { Code, CheckCircle, AlertTriangle, RotateCcw, Copy, Info } from "lucide-react";

interface EditorViewProps {
  code: string;
  onChange: (newCode: string) => void;
  compileError: string | null;
  onReset: () => void;
  readOnly?: boolean;
  readOnlyReason?: string;
}

export default function EditorView({ code, onChange, compileError, onReset, readOnly = false, readOnlyReason }: EditorViewProps) {
  const [copied, setCopied] = useState(false);
  const [internalCode, setInternalCode] = useState(code);

  // Sync internal code when preset or AI changes the outer code
  useEffect(() => {
    setInternalCode(code);
  }, [code]);

  const handleCopy = () => {
    navigator.clipboard.writeText(internalCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    const val = e.target.value;
    setInternalCode(val);
    onChange(val);
  };

  return (
    <div className="space-y-4 flex flex-col h-full">
      {/* Editor Header info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Code className="w-4 h-4 text-orange-500" />
          <h3 className="text-xs font-mono text-slate-400 uppercase tracking-wider">
            GLSL 片元着色器 (Fragment Shader)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-editor-copy"
            onClick={handleCopy}
            className="p-1 px-2 bg-slate-900 border border-slate-800 rounded text-[10px] font-mono text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
            title="复制着色器代码"
          >
            <Copy className="w-3 h-3" />
            {copied ? "已复制" : "复制"}
          </button>
          <button
            id="btn-editor-reset"
            onClick={onReset}
            className="p-1 px-2 bg-slate-900 border border-slate-800 rounded text-[10px] font-mono text-slate-400 hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
            title="恢复预设默认代码"
          >
            <RotateCcw className="w-3 h-3" />
            重置
          </button>
        </div>
      </div>

      {/* Code Textarea container */}
      <div className="relative flex-1 min-h-[300px] flex flex-col border border-slate-850 rounded-xl overflow-hidden bg-slate-950 font-mono text-xs">
        {readOnly && (
          <div className="border-b border-orange-500/20 bg-orange-500/10 px-3 py-2 text-[11px] text-orange-100/90 font-sans leading-relaxed">
            {readOnlyReason || "当前 Shader 是只读原型，可复制查看，但不能直接改写。"}
          </div>
        )}

        {/* Line Numbers Sidebar + Textarea */}
        <div className="relative flex-1 flex overflow-hidden">
          {/* Custom fake line numbers for aesthetic */}
          <div className="w-9 bg-slate-900/60 text-slate-600 text-[10px] py-3 text-right pr-2 select-none font-mono border-r border-slate-900">
            {Array.from({ length: 40 }).map((_, idx) => (
              <div key={idx} className="h-5 leading-5">{idx + 1}</div>
            ))}
          </div>

          {/* Interactive Textarea with tab support */}
          <textarea
            id="glsl-shader-code-textarea"
            value={internalCode}
            onChange={handleTextareaChange}
            readOnly={readOnly}
            spellCheck="false"
            className={`flex-1 bg-transparent border-0 p-3 py-3 h-full resize-none focus:outline-none focus:ring-0 leading-5 whitespace-pre overflow-x-auto overflow-y-auto selection:bg-orange-500/20 font-mono text-xs ${
              readOnly ? "text-slate-400 cursor-text" : "text-slate-200"
            }`}
          />
        </div>

        {/* Compiler Status Log Bar */}
        <div className="border-t border-slate-900 px-4 py-2 bg-slate-900/40 flex items-center justify-between text-[11px] font-mono select-none">
          {compileError ? (
            <div className="flex items-center gap-1.5 text-rose-500">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>编译失败 / 存在语法错误</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-emerald-500">
              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
              <span>WebGL 编译成功 60 FPS</span>
            </div>
          )}
        </div>
      </div>

      {/* Compilation Log Box */}
      {compileError && (
        <div className="p-3 bg-red-950/20 border border-red-500/10 rounded-xl space-y-1 overflow-x-auto">
          <div className="flex items-center gap-1 text-red-400 text-[10px] font-mono uppercase tracking-wider">
            <AlertTriangle className="w-3 h-3" />
            错误诊断日志 (WebGL Web-Console Log):
          </div>
          <pre className="text-[11px] font-mono text-red-300 leading-normal whitespace-pre-wrap">
            {compileError}
          </pre>
        </div>
      )}

      {/* Quick Shader Tips */}
      <div className="p-3 bg-slate-900/40 border border-slate-900 rounded-xl flex gap-2">
        <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-slate-400 leading-normal font-sans">
          <b>着色器小提示:</b> WebGL 着色器运行在 GPU 上。Shader 原型用于确定底层视觉算法；焰色、状态和合盘 tab 负责生成可保存的设计配方。
        </p>
      </div>
    </div>
  );
}
