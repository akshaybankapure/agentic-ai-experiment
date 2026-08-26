import React from "react";
import { BookOpen, CheckCircle, Clock, User } from "lucide-react";
import { SessionState } from "../types";

interface SessionContextBarProps {
  sessionState: SessionState | null;
}

export const SessionContextBar: React.FC<SessionContextBarProps> = ({
  sessionState,
}) => {
  if (!sessionState) return null;

  const hasContext =
    sessionState.current_program ||
    sessionState.applicant_id ||
    sessionState.application_status;

  if (!hasContext) return null;

  return (
    <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-2 text-xs">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
        <span className="font-medium text-slate-500 uppercase tracking-wider text-[10px]">
          Active Context:
        </span>

        {sessionState.current_program && (
          <div className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-slate-700 border border-slate-200 shadow-2xs">
            <BookOpen className="h-3 w-3 text-slate-500" />
            <span>{sessionState.current_program}</span>
          </div>
        )}

        {sessionState.applicant_id && (
          <div className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-slate-700 border border-slate-200 shadow-2xs">
            <User className="h-3 w-3 text-slate-500" />
            <span className="font-mono font-medium">{sessionState.applicant_id}</span>
            {sessionState.applicant_name && (
              <span className="text-slate-400">({sessionState.applicant_name})</span>
            )}
          </div>
        )}

        {sessionState.application_status && (
          <div className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-slate-700 border border-slate-200 shadow-2xs">
            {sessionState.application_status === "Accepted" ? (
              <CheckCircle className="h-3 w-3 text-emerald-600" />
            ) : (
              <Clock className="h-3 w-3 text-amber-600" />
            )}
            <span className="font-medium text-slate-800">
              {sessionState.application_status}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
