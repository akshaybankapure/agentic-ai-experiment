import React from "react";
import { RotateCcw } from "lucide-react";
import { SessionState } from "../types";

interface HeaderProps {
  sessionState: SessionState | null;
  onResetSession: () => void;
  isResetting: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  sessionState,
  onResetSession,
  isResetting,
}) => {
  return (
    <nav className="flex items-center justify-between px-4 sm:px-8 py-3.5 bg-[#1E3A8A] text-white shadow-md shrink-0">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center shadow-xs">
          <div className="w-4 h-4 border-2 border-[#1E3A8A] transform rotate-45"></div>
        </div>
        <div className="flex items-baseline flex-wrap">
          <span className="font-bold text-base sm:text-lg tracking-tight">
            Apex University
          </span>
          <span className="font-light opacity-85 text-xs sm:text-sm ml-2">
            Enrollment Assistant
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-6 text-sm font-medium">
        {sessionState && (
          <span className="hidden sm:inline-block opacity-75 uppercase tracking-widest text-[10px] font-mono">
            Session: {sessionState.session_id.substring(0, 10).toUpperCase()}
          </span>
        )}
        <button
          id="reset-conversation-btn"
          onClick={onResetSession}
          disabled={isResetting}
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 bg-[#3B82F6] hover:bg-blue-600 active:bg-blue-700 text-white rounded-md text-xs font-medium shadow-xs transition-colors disabled:opacity-50"
          title="Start a new conversation session"
        >
          <RotateCcw className={`h-3 w-3 ${isResetting ? "animate-spin" : ""}`} />
          <span>New Conversation</span>
        </button>
      </div>
    </nav>
  );
};
