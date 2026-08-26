import React, { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  onSelectPrompt?: (prompt: string) => void;
  placeholder?: string;
}

const QUICK_SUGGESTIONS = [
  "What is the tuition cost?",
  "When is the submission deadline?",
  "What documents do I still need to submit?",
  "Can I get a fee waiver?",
];

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isLoading,
  onSelectPrompt,
  placeholder = "Ask a question about your enrollment...",
}) => {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    onSendMessage(input.trim());
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        120
      )}px`;
    }
  };

  const handleQuickPromptClick = (text: string) => {
    if (onSelectPrompt) {
      onSelectPrompt(text);
    } else {
      onSendMessage(text);
    }
  };

  useEffect(() => {
    if (!isLoading && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isLoading]);

  return (
    <div className="p-4 sm:p-6 border-t border-slate-100 bg-slate-50 shrink-0">
      {/* Quick Suggestion Pills */}
      <div className="flex gap-2 sm:gap-3 mb-3.5 overflow-x-auto pb-1 scrollbar-none">
        {QUICK_SUGGESTIONS.map((suggestion, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleQuickPromptClick(suggestion)}
            disabled={isLoading}
            className="whitespace-nowrap px-3.5 py-1.5 bg-white border border-slate-200 rounded-full text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 active:scale-98 transition-all shadow-2xs disabled:opacity-50 shrink-0"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-end gap-2.5 sm:gap-3">
        <div className="relative flex-1 bg-white border border-slate-300 rounded-xl shadow-xs focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
          <textarea
            id="chat-input-textarea"
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            className="w-full resize-none bg-transparent px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-50 max-h-32 min-h-[44px] leading-snug"
          />
        </div>
        <button
          id="send-message-btn"
          type="submit"
          disabled={!input.trim() || isLoading}
          className="bg-[#1E3A8A] text-white h-11 w-11 rounded-xl hover:bg-[#152963] active:scale-95 transition-all flex items-center justify-center shadow-xs shrink-0 disabled:opacity-40 disabled:hover:bg-[#1E3A8A]"
          title="Send message (Enter)"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      <p className="text-center text-[10px] text-slate-400 mt-3">
        Verified Enrollment Agent • Connected to Apex Information Registry
      </p>
    </div>
  );
};
