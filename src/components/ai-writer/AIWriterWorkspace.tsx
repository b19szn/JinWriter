"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Mic, ArrowUp, Plus, User, Bot, FileText, Loader2, Sparkles, Copy } from "lucide-react";
import { MODELS } from "@/lib/constants";
import { useCurrentUser } from "@/components/auth/UserProvider";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
}

export default function AIWriterWorkspace() {
  const user = useCurrentUser();
  const [model, setModel] = useState(MODELS[0].id);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "ai",
        content: "I can certainly help you with that! JinWriter's AI Writer is designed to help you brainstorm, draft, and refine your content. What specific tone or style would you like to aim for?",
      };
      setMessages((prev) => [...prev, aiMessage]);
      setIsGenerating(false);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-stone-50 text-stone-900 relative">
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-stone-50 to-transparent pointer-events-none">
        <div className="relative pointer-events-auto">
          <button
            onClick={() => setShowModelDropdown(!showModelDropdown)}
            className="flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 backdrop-blur-sm px-4 py-2 text-[13px] font-medium text-stone-700 hover:bg-stone-50 transition-colors shadow-sm"
          >
            {MODELS.find((m) => m.id === model)?.label}
            <ChevronDown size={14} className="text-stone-500" />
          </button>

          {showModelDropdown && (
            <div className="absolute top-full left-0 mt-2 w-48 rounded-md border border-stone-200 bg-white p-1.5 shadow-xl">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setModel(m.id);
                    setShowModelDropdown(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                    model === m.id
                      ? "bg-stone-100 text-stone-900 font-medium"
                      : "text-stone-500 hover:bg-stone-50 hover:text-stone-900"
                  }`}
                >
                  {m.label}
                  {model === m.id && <Sparkles size={14} className="text-ink-500" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {messages.length === 0 ? (
        // Empty State (Centered)
        <div className="flex-1 flex flex-col items-center justify-center p-6 mt-10">
          <div className="text-center mb-8 animate-fade-in-up">
            <div className="flex items-center justify-center gap-2 text-stone-500 font-medium mb-3">
              <div className="flex items-center justify-center w-6 h-6 rounded bg-ink-600 text-white shadow-sm">
                <Sparkles size={12} />
              </div>
              Good Afternoon{user ? ` ${user.name.split(" ")[0]}` : ""}
            </div>
            <h1 className="text-[28px] font-medium text-stone-900 leading-tight">
              How can I help you today?
            </h1>
          </div>

          <div className="w-full max-w-xl mx-auto">
            <div className="relative flex flex-col rounded-lg border border-stone-200 bg-white shadow-lg focus-within:border-stone-400 focus-within:ring-1 focus-within:ring-stone-400 transition-all">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me to write anything..."
                className="w-full max-h-[200px] min-h-[60px] resize-none bg-transparent px-5 py-4 text-[15px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none"
                rows={1}
              />
              <div className="flex items-center justify-between px-3 pb-3">
                <div className="flex items-center gap-2">
                  <button className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors">
                    <Plus size={18} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors">
                    <Mic size={18} />
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                      input.trim()
                        ? "bg-ink-700 text-white hover:bg-ink-800"
                        : "bg-stone-100 text-stone-400"
                    }`}
                  >
                    <ArrowUp size={18} />
                  </button>
                </div>
              </div>
            </div>
            <p className="text-center text-[12px] text-stone-500 mt-4">
              AI can make mistakes. Always verify critical information before acting on it.
            </p>
          </div>
        </div>
      ) : (
        // Chat State
        <div className="flex-1 flex flex-col items-center overflow-hidden">
          {/* Messages Scroll Area */}
          <div className="flex-1 w-full overflow-y-auto pt-20 pb-4 px-4 custom-scrollbar">
            <div className="w-full max-w-xl mx-auto space-y-8">
              {messages.map((msg) => (
                <div key={msg.id} className="flex flex-col gap-2">
                  {msg.role === "user" ? (
                    <div className="flex items-start justify-end gap-4">
                      <div className="bg-stone-100 text-stone-900 px-5 py-3 rounded-lg rounded-tr-sm max-w-[85%] text-[15px] leading-relaxed shadow-sm whitespace-pre-wrap border border-stone-200">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1 flex items-center justify-center w-8 h-8 rounded-lg bg-ink-600 text-white shadow-sm">
                        <Sparkles size={16} />
                      </div>
                      <div className="flex flex-col gap-1.5 max-w-[85%]">
                        <div className="text-[13px] font-medium text-stone-500">JinWriter AI</div>
                        <div className="text-stone-900 text-[15px] leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <button className="text-[12px] text-stone-400 hover:text-stone-700 transition-colors flex items-center gap-1">
                            <Copy size={12} /> Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              
              {isGenerating && (
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1 flex items-center justify-center w-8 h-8 rounded-lg bg-ink-600 text-white shadow-sm">
                    <Sparkles size={16} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="text-[13px] font-medium text-stone-500">JinWriter AI</div>
                    <div className="flex items-center h-[24px]">
                       <Loader2 size={16} className="text-stone-400 animate-spin" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={endOfMessagesRef} className="h-4" />
            </div>
          </div>

          {/* Sticky Bottom Input */}
          <div className="w-full p-4 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent">
            <div className="w-full max-w-xl mx-auto">
              <div className="relative flex flex-col rounded-lg border border-stone-200 bg-white shadow-lg focus-within:border-stone-400 focus-within:ring-1 focus-within:ring-stone-400 transition-all">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a follow-up question..."
                  className="w-full max-h-[200px] min-h-[52px] resize-none bg-transparent px-5 py-3.5 text-[15px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  rows={1}
                />
                <div className="flex items-center justify-between px-3 pb-3">
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors">
                      <Plus size={18} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors">
                      <Mic size={18} />
                    </button>
                    <button
                      onClick={handleSend}
                      disabled={!input.trim()}
                      className={`flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                        input.trim()
                          ? "bg-ink-700 text-white hover:bg-ink-800"
                          : "bg-stone-100 text-stone-400"
                      }`}
                    >
                      <ArrowUp size={18} />
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-center text-[11px] text-stone-500 mt-3">
                AI can make mistakes. Always verify critical information.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
