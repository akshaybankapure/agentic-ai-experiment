import React from "react";
import { AlertCircle, Bot, User } from "lucide-react";
import { ChatMessage } from "../types";
import { ToolTracePanel } from "./ToolTracePanel";

interface ChatMessageItemProps {
  message: ChatMessage;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ message }) => {
  const isUser = message.role === "user";

  // APPLICANT (USER) -> RIGHT SIDE
  if (isUser) {
    return (
      <div className="flex w-full justify-end">
        <div className="flex flex-col gap-1.5 max-w-[85%] sm:max-w-[75%] items-end">
          <div className="flex items-center gap-1.5 mr-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Applicant</span>
            <div className="w-4 h-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center">
              <User className="w-2.5 h-2.5" />
            </div>
          </div>

          <div className="bg-slate-100 p-4 rounded-2xl rounded-tr-none text-slate-800 text-sm leading-relaxed border border-slate-200/80 shadow-2xs">
            <div className="whitespace-pre-wrap">{message.content}</div>
            <div className="mt-1.5 text-[10px] text-slate-400 text-right">
              {new Date(message.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ASSISTANT AGENT -> LEFT SIDE
  return (
    <div className="flex w-full justify-start">
      <div className="flex flex-col gap-1.5 max-w-[85%] sm:max-w-[78%] items-start">
        <div className="flex items-center gap-1.5 ml-1 text-[10px] font-bold text-blue-600 uppercase tracking-wider">
          <div className="w-4 h-4 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center">
            <Bot className="w-2.5 h-2.5" />
          </div>
          <span>Assistant Agent</span>
        </div>

        <div
          className={`p-4 rounded-2xl rounded-tl-none text-sm leading-relaxed ${
            message.error
              ? "border border-rose-200 bg-rose-50 text-rose-900 shadow-2xs"
              : "bg-blue-600 text-white shadow-lg shadow-blue-600/10"
          }`}
        >
          {message.error && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 mb-1.5">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Admissions Service Error</span>
            </div>
          )}

          <div className="whitespace-pre-wrap leading-relaxed">{message.content}</div>

          {message.trace && message.trace.length > 0 && (
            <ToolTracePanel traces={message.trace} />
          )}

          <div
            className={`mt-2 text-[10px] text-left ${
              message.error ? "text-rose-400" : "text-blue-200"
            }`}
          >
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
