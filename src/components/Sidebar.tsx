import React from "react";
import { Sparkles, Cpu, BookOpen, UserCheck, ShieldCheck, ChevronDown, ChevronRight, Wrench } from "lucide-react";
import { SessionState, ToolTrace } from "../types";

interface SidebarProps {
  sessionState: SessionState | null;
  recentTraces: ToolTrace[];
}

export const Sidebar: React.FC<SidebarProps> = ({ sessionState, recentTraces }) => {
  return (
    <aside className="w-[320px] bg-slate-50 border-r border-slate-200 flex flex-col p-6 gap-6 overflow-y-auto shrink-0 hidden lg:flex">
      {/* Assistant Capabilities */}
      <div>
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
          Assistant Capabilities
        </h3>
        <div className="space-y-2">
          <div className="bg-white p-3 border border-slate-200 rounded-lg text-xs shadow-2xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <BookOpen className="h-3.5 w-3.5 text-blue-600" />
              <span>Program Intelligence</span>
            </div>
            <p className="text-slate-500 mt-1 leading-relaxed">
              Access verified curriculum, prerequisites, and tuition for degree programs.
            </p>
          </div>

          <div className="bg-white p-3 border border-slate-200 rounded-lg text-xs shadow-2xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Application Tracking</span>
            </div>
            <p className="text-slate-500 mt-1 leading-relaxed">
              Real-time status checks, checklist review, and next steps via Applicant ID.
            </p>
          </div>

          <div className="bg-white p-3 border border-slate-200 rounded-lg text-xs shadow-2xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>Policy & Escalation</span>
            </div>
            <p className="text-slate-500 mt-1 leading-relaxed">
              Strict factual grounding with counselor referral for out-of-scope inquiries.
            </p>
          </div>
        </div>
      </div>

      {/* Active Agent Context */}
      <div>
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
          Active Agent Context
        </h3>
        <div className="bg-slate-900 rounded-lg p-4 text-[#94A3B8] font-mono text-[11px] leading-relaxed shadow-xs">
          <div className="mb-2 text-emerald-400 border-b border-slate-700 pb-1 flex items-center justify-between">
            <span>// Current State</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>
          <div>
            applicant_id:{" "}
            <span className="text-blue-300">
              {sessionState?.applicant_id ? `'${sessionState.applicant_id}'` : "null"}
            </span>
          </div>
          {sessionState?.applicant_name && (
            <div>
              applicant_name:{" "}
              <span className="text-blue-300">'{sessionState.applicant_name}'</span>
            </div>
          )}
          <div>
            current_program:{" "}
            <span className="text-blue-300">
              {sessionState?.current_program ? `'${sessionState.current_program}'` : "null"}
            </span>
          </div>
          <div>
            application_status:{" "}
            <span className="text-emerald-300">
              {sessionState?.application_status ? `'${sessionState.application_status}'` : "null"}
            </span>
          </div>
          <div>
            last_tool:{" "}
            <span className="text-amber-400">
              {sessionState?.last_tool
                ? `'${sessionState.last_tool}'`
                : recentTraces.length > 0
                ? `'${recentTraces[recentTraces.length - 1].tool}'`
                : "null"}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Tool Activity */}
      <div className="flex-1">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-between">
          <span>Recent Tool Activity</span>
          <span className="text-[10px] font-mono text-slate-400">
            ({recentTraces.length})
          </span>
        </h3>

        {recentTraces.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
            No tool executions yet in this session
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {recentTraces.map((trace, idx) => (
              <details key={idx} className="group" open={idx === recentTraces.length - 1}>
                <summary className="list-none cursor-pointer flex items-center justify-between text-xs font-medium text-slate-700 bg-slate-100 p-2.5 rounded-md hover:bg-slate-200 transition-colors">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                    <span className="font-mono text-[11px] truncate max-w-[170px]">{trace.tool}</span>
                  </span>
                  <span className="text-slate-400 group-open:rotate-180 transition-transform text-[10px]">
                    ▼
                  </span>
                </summary>
                <div className="mt-1 p-2.5 bg-slate-900 text-slate-300 border border-slate-800 text-[10px] font-mono rounded-md overflow-x-auto shadow-xs">
                  <div className="text-slate-400 mb-1">
                    args: <span className="text-blue-300">{JSON.stringify(trace.arguments)}</span>
                  </div>
                  <pre className="text-emerald-400 whitespace-pre-wrap">
                    {JSON.stringify(trace.result, null, 2)}
                  </pre>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
