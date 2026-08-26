import React, { useState, useEffect, useRef, useMemo } from "react";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { StarterPrompts } from "./components/StarterPrompts";
import { ChatMessageItem } from "./components/ChatMessageItem";
import { ChatInput } from "./components/ChatInput";
import { ChatMessage, SessionState, ToolTrace } from "./types";
import { sendChatMessage, createNewSession } from "./api/client";
import { Loader2, AlertCircle } from "lucide-react";

const SESSION_STORAGE_KEY = "enrollment_assistant_session_id";
const MESSAGES_STORAGE_KEY = "enrollment_assistant_messages";

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(MESSAGES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [sessionState, setSessionState] = useState<SessionState | null>(() => {
    const savedId = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return savedId ? { session_id: savedId } : null;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync messages to session storage
  useEffect(() => {
    try {
      sessionStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore storage quota error
    }
  }, [messages]);

  // Aggregate all traces for the sidebar
  const recentTraces = useMemo<ToolTrace[]>(() => {
    const allTraces: ToolTrace[] = [];
    messages.forEach((msg) => {
      if (msg.trace && msg.trace.length > 0) {
        allTraces.push(...msg.trace);
      }
    });
    return allTraces;
  }, [messages]);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    setErrorMessage(null);
    const userMsgId = `user_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const currentSessionId = sessionState?.session_id;
      const response = await sendChatMessage(text, currentSessionId);

      // Persist session ID
      if (response.session_id) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, response.session_id);
      }

      if (response.session_state) {
        setSessionState(response.session_state);
      } else if (response.session_id) {
        setSessionState({ session_id: response.session_id });
      }

      const assistantMsg: ChatMessage = {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: response.message,
        timestamp: Date.now(),
        trace: response.trace,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error("Chat error:", err);
      const errMsg = err.message || "Unable to reach the enrollment assistant service.";
      setErrorMessage(errMsg);

      const errorAssistantMsg: ChatMessage = {
        id: `assistant_err_${Date.now()}`,
        role: "assistant",
        content: "Sorry, I encountered an issue connecting to the admissions system. Please try again.",
        timestamp: Date.now(),
        error: true,
      };
      setMessages((prev) => [...prev, errorAssistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSession = async () => {
    setIsResetting(true);
    try {
      const newSession = await createNewSession();
      setSessionState(newSession);
      sessionStorage.setItem(SESSION_STORAGE_KEY, newSession.session_id);
      setMessages([]);
      sessionStorage.removeItem(MESSAGES_STORAGE_KEY);
      setErrorMessage(null);
    } catch (err) {
      console.error("Error creating new session:", err);
      const fallbackId = `sess_${Math.random().toString(36).substring(2, 11)}`;
      setSessionState({ session_id: fallbackId });
      sessionStorage.setItem(SESSION_STORAGE_KEY, fallbackId);
      setMessages([]);
      sessionStorage.removeItem(MESSAGES_STORAGE_KEY);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="flex h-screen w-full flex-col bg-[#F8FAFC] font-sans overflow-hidden">
      {/* Sleek Top Navigation */}
      <Header
        sessionState={sessionState}
        onResetSession={handleResetSession}
        isResetting={isResetting}
      />

      {/* Main Container with Sidebar + Chat Area */}
      <main className="flex flex-1 overflow-hidden">
        {/* Left Sleek Sidebar */}
        <Sidebar sessionState={sessionState} recentTraces={recentTraces} />

        {/* Central Chat View */}
        <section className="flex-1 flex flex-col bg-white relative overflow-hidden">
          {/* Error Banner */}
          {errorMessage && (
            <div className="mx-6 mt-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 shrink-0">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="font-semibold text-rose-700 underline hover:text-rose-900 ml-2"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Messages Scroll Area */}
          <div className="flex-1 p-6 sm:p-8 overflow-y-auto space-y-6">
            {messages.length === 0 ? (
              <StarterPrompts
                onSelectPrompt={handleSendMessage}
                disabled={isLoading}
              />
            ) : (
              <div className="space-y-6 max-w-4xl mx-auto flex flex-col">
                {messages.map((msg) => (
                  <ChatMessageItem key={msg.id} message={msg} />
                ))}

                {/* Loading state indicator on LEFT */}
                {isLoading && (
                  <div className="flex w-full justify-start">
                    <div className="flex flex-col gap-1.5 max-w-[85%] sm:max-w-[78%] items-start">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider ml-1">
                        Assistant Agent
                      </span>
                      <div className="bg-blue-600 text-white p-4 rounded-2xl rounded-tl-none text-xs flex items-center gap-2.5 shadow-lg shadow-blue-600/10">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-200" />
                        <span>Verifying university records & executing admissions tools...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Sleek Input Footer */}
          <ChatInput
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            onSelectPrompt={handleSendMessage}
          />
        </section>
      </main>
    </div>
  );
}
