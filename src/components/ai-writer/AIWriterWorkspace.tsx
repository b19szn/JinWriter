"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowUp, Check, ChevronDown, Copy, Loader2, Sparkles, Square, X } from "lucide-react";
import { useCurrentUser } from "@/components/auth/UserProvider";
import type { ChatStreamLine, PublicModel } from "@/lib/ai/shared";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
  /** Public name of the model that wrote an AI message. */
  modelName?: string;
  failed?: boolean;
}

interface Notice {
  message: string;
  upgrade?: boolean;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

function Composer({
  value,
  onChange,
  onSend,
  onStop,
  generating,
  placeholder,
  minHeight,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  generating: boolean;
  placeholder: string;
  minHeight: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);
  const canSend = value.trim().length > 0 && !generating;

  return (
    <div className="relative flex flex-col rounded-lg border border-stone-200 bg-white shadow-lg transition-all focus-within:border-stone-400 focus-within:ring-1 focus-within:ring-stone-400">
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }}
        placeholder={placeholder}
        aria-label="Message"
        className={`w-full max-h-[200px] ${minHeight} resize-none bg-transparent px-5 py-4 text-[0.9375rem] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none`}
        rows={1}
      />
      <div className="flex items-center justify-end px-3 pb-3">
        {generating ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-white transition-colors hover:bg-ink-800"
          >
            <Square size={12} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            aria-label="Send"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              canSend ? "bg-ink-700 text-white hover:bg-ink-800" : "bg-stone-100 text-stone-400"
            }`}
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
      className="flex items-center gap-1 text-[0.75rem] text-stone-400 transition-colors hover:text-stone-700"
    >
      {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function AIWriterWorkspace({ models, defaultSlug }: { models: PublicModel[]; defaultSlug: string | null }) {
  const user = useCurrentUser();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [model, setModel] = useState(defaultSlug ?? models[0]?.slug ?? "");
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  const current = models.find((m) => m.slug === model) ?? models[0];

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isGenerating]);

  useEffect(() => {
    if (!showModelDropdown) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !dropdownRef.current?.contains(e.target as Node)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [showModelDropdown]);

  // Stop any reply in progress when leaving the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isGenerating || !current) return;

    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: text };
    const aiId = crypto.randomUUID();
    const history = [...messages.filter((m) => !m.failed), userMessage].map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setNotice(null);
    setIsGenerating(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const update = (fn: (m: Message) => Message) =>
      setMessages((prev) => (prev.some((m) => m.id === aiId) ? prev.map((m) => (m.id === aiId ? fn(m) : m)) : [...prev, fn({ id: aiId, role: "ai", content: "", modelName: current.name })]));

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: current.slug, messages: history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        // The message wasn't processed: put the text back so it isn't lost.
        setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
        setInput(text);
        setNotice({ message: data.error ?? "Something went wrong. Please try again.", upgrade: Boolean(data.upgrade) });
        return;
      }

      startTransition(() => router.refresh()); // update today's usage in the header

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          let ev: ChatStreamLine;
          try {
            ev = JSON.parse(line);
          } catch {
            continue;
          }
          if (ev.t === "text") update((m) => ({ ...m, content: m.content + ev.v }));
          else if (ev.t === "error") update((m) => ({ ...m, content: m.content ? `${m.content}\n\n${ev.v}` : ev.v, failed: true }));
        }
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        update((m) => ({ ...m, content: m.content || "The connection was interrupted. Please try again.", failed: !m.content }));
      }
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const stop = () => abortRef.current?.abort();

  const lastIsStreamingAI = isGenerating && messages[messages.length - 1]?.role === "ai";

  const modelPicker = models.length > 0 && current && (
    <div ref={dropdownRef} className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setShowModelDropdown((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={showModelDropdown}
        className="flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-4 py-2 text-[0.8125rem] font-medium text-stone-700 shadow-sm backdrop-blur-sm transition-colors hover:bg-stone-50"
      >
        {current.name}
        <ChevronDown size={14} className="text-stone-500" />
      </button>
      {showModelDropdown && (
        <div role="listbox" aria-label="Model" className="absolute left-0 top-full mt-2 w-64 rounded-md border border-stone-200 bg-white p-1.5 shadow-xl">
          {models.map((m) => (
            <button
              key={m.slug}
              type="button"
              role="option"
              aria-selected={current.slug === m.slug}
              onClick={() => {
                setModel(m.slug);
                setShowModelDropdown(false);
              }}
              className={`flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left text-[0.8125rem] transition-colors ${
                current.slug === m.slug ? "bg-stone-100 font-medium text-stone-900" : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
              }`}
            >
              <span className="min-w-0">
                <span className="block">{m.name}</span>
                {m.description && <span className="mt-0.5 block text-[0.71875rem] font-normal text-stone-500">{m.description}</span>}
              </span>
              {current.slug === m.slug && <Sparkles size={14} className="mt-0.5 shrink-0 text-ink-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const noticeBox = notice && (
    <div role="alert" className="mb-3 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.84375rem] text-amber-950 animate-fade-in">
      <AlertTriangle size={17} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
      <p className="flex-1 leading-snug">
        {notice.message}{" "}
        {notice.upgrade && (
          <Link href="/dashboard/billing#plans" className="font-semibold text-ink-700 underline underline-offset-2 hover:text-ink-800">
            Upgrade your plan
          </Link>
        )}
      </p>
      <button type="button" onClick={() => setNotice(null)} className="text-amber-700 hover:text-amber-950" aria-label="Dismiss">
        <X size={15} />
      </button>
    </div>
  );

  if (!models.length) {
    return (
      <div className="flex flex-1 items-center justify-center bg-stone-50 p-6">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-ink-50 text-ink-700">
            <Sparkles size={22} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-[1.5rem] font-medium text-stone-900">AI Writer isn&apos;t available yet</h1>
          <p className="mt-2 text-[0.875rem] text-stone-500">
            {user?.isAdmin ? "Add a model in the admin panel to turn it on." : "No model is available on your plan right now. Please check back soon."}
          </p>
          {user?.isAdmin ? (
            <Link href="/admin/ai" className="mt-5 inline-flex rounded-lg bg-ink-700 px-4 py-2 text-[0.84375rem] font-medium text-white hover:bg-ink-800">
              Set up AI models
            </Link>
          ) : (
            <Link href="/dashboard/billing#plans" className="mt-5 inline-flex rounded-lg border border-stone-300 bg-white px-4 py-2 text-[0.84375rem] font-medium text-stone-800 hover:bg-stone-50">
              See plans
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-1 flex-col bg-stone-50 text-stone-900">
      {/* Top Bar */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-stone-50 to-transparent p-4">
        {modelPicker}
      </div>

      {messages.length === 0 ? (
        <div className="mt-10 flex flex-1 flex-col items-center justify-center p-6">
          <div className="mb-8 text-center animate-fade-in-up">
            <div className="mb-3 flex items-center justify-center gap-2 font-medium text-stone-500">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-ink-600 text-white shadow-sm">
                <Sparkles size={12} />
              </div>
              <span suppressHydrationWarning>
                {greeting()}
                {user ? ` ${user.name.split(" ")[0]}` : ""}
              </span>
            </div>
            <h1 className="text-[1.75rem] font-medium leading-tight text-stone-900">How can I help you today?</h1>
          </div>

          <div className="mx-auto w-full max-w-xl">
            {noticeBox}
            <Composer
              value={input}
              onChange={setInput}
              onSend={handleSend}
              onStop={stop}
              generating={isGenerating}
              placeholder="Ask me to write anything..."
              minHeight="min-h-[60px]"
            />
            <p className="mt-4 text-center text-[0.75rem] text-stone-500">AI can make mistakes. Always verify critical information before acting on it.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center overflow-hidden">
          <div className="custom-scrollbar w-full flex-1 overflow-y-auto px-4 pb-4 pt-20">
            <div className="mx-auto w-full max-w-xl space-y-8">
              {messages.map((msg, i) => (
                <div key={msg.id} className="flex flex-col gap-2">
                  {msg.role === "user" ? (
                    <div className="flex items-start justify-end gap-4">
                      <div className="max-w-[85%] whitespace-pre-wrap rounded-lg rounded-tr-sm border border-stone-200 bg-stone-100 px-5 py-3 text-[0.9375rem] leading-relaxed text-stone-900 shadow-sm">
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-4">
                      <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-ink-600 text-white shadow-sm">
                        <Sparkles size={16} />
                      </div>
                      <div className="flex min-w-0 max-w-[85%] flex-col gap-1.5">
                        <div className="text-[0.8125rem] font-medium text-stone-500">{msg.modelName}</div>
                        <div className={`whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed ${msg.failed ? "text-rose-700" : "text-stone-900"}`}>
                          {msg.content}
                          {lastIsStreamingAI && i === messages.length - 1 && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-stone-400 align-middle" />}
                        </div>
                        {!(lastIsStreamingAI && i === messages.length - 1) && !msg.failed && msg.content && (
                          <div className="mt-2 flex items-center gap-2">
                            <CopyButton text={msg.content} />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {isGenerating && !lastIsStreamingAI && (
                <div className="flex items-start gap-4">
                  <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-ink-600 text-white shadow-sm">
                    <Sparkles size={16} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="text-[0.8125rem] font-medium text-stone-500">{current?.name}</div>
                    <div className="flex h-[24px] items-center">
                      <Loader2 size={16} className="animate-spin text-stone-400" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={endOfMessagesRef} className="h-4" />
            </div>
          </div>

          <div className="w-full bg-gradient-to-t from-stone-50 via-stone-50 to-transparent p-4">
            <div className="mx-auto w-full max-w-xl">
              {noticeBox}
              <Composer
                value={input}
                onChange={setInput}
                onSend={handleSend}
                onStop={stop}
                generating={isGenerating}
                placeholder="Ask a follow-up question..."
                minHeight="min-h-[52px]"
              />
              <p className="mt-3 text-center text-[0.6875rem] text-stone-500">AI can make mistakes. Always verify critical information.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
