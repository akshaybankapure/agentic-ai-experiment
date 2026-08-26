import React, { useState } from "react";
import { ChevronDown, ChevronRight, Cpu, Wrench } from "lucide-react";
import { ToolTrace } from "../types";

interface ToolTracePanelProps {
  traces: ToolTrace[];
}

export const ToolTracePanel: React.FC<ToolTracePanelProps> = ({ traces }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!traces || traces.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 pt-2.5 border-t border-blue-400/40">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-100 hover:text-white transition-colors py-0.5"
        title="Toggle tool execution activity"
      >
        <Cpu className="h-3.5 w-3.5 text-blue-200" />
        <span>Verified Tool Grounding ({traces.length} {traces.length === 1 ? "call" : "calls"})</span>
        {isOpen ? (
          <ChevronDown className="h-3 w-3 text-blue-200" />
        ) : (
          <ChevronRight className="h-3 w-3 text-blue-200" />
        )}
      </button>

      {isOpen && (
        <div className="mt-2 space-y-2 rounded-lg bg-slate-900 text-slate-100 p-3 text-xs font-mono shadow-md border border-slate-800 text-left">
          {traces.map((trace, idx) => (
            <div key={idx} className="border-b border-slate-800 pb-2.5 last:border-0 last:pb-0">
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold mb-1 text-[11px]">
                <Wrench className="h-3 w-3" />
                <span>{trace.tool}</span>
              </div>
              <div className="text-[10.5px] text-slate-400">
                <span className="text-slate-500">args: </span>
                <span className="text-blue-300">{JSON.stringify(trace.arguments)}</span>
              </div>
              <div className="text-[10.5px] text-slate-400 mt-1">
                <span className="text-slate-500">result: </span>
                <pre className="mt-0.5 text-emerald-400 whitespace-pre-wrap font-mono text-[10px] bg-slate-950/80 p-2 rounded-md overflow-x-auto border border-slate-800">
                  {JSON.stringify(trace.result, null, 2)}
                </pre>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
