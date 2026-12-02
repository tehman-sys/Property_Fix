"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Send, Sparkles, Trash2 } from "lucide-react";
import { Header } from "../components/Parts";
import { authFetch } from "../lib/api";
import { btnGhost, btnPrimary, inputCls } from "../lib/ui";
import type { ChatMsg } from "../lib/types";

const API = process.env.NEXT_PUBLIC_API_URL;

const starters = [
  "Who hasn't paid this month?",
  "Which unit has the most repairs?",
  "Which leases end soon?",
  "Give me a summary of open repairs",
];

export function AssistantView({
  messages, setMessages,
}: {
  messages: ChatMsg[];
  setMessages: Dispatch<SetStateAction<ChatMsg[]>>;
}) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (q.length < 2 || busy) return;
    const next: ChatMsg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setInput("");
    setSuggestions([]);
    setError("");
    setBusy(true);
    try {
      const res = await authFetch(`${API}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // only the last 8 turns are sent
        body: JSON.stringify({ messages: next.slice(-8).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not get an answer");
        return;
      }
      setMessages((all) => [...all, { role: "assistant" as const, content: data.answer, found: data.found }].slice(-40));
      setSuggestions(data.suggestions ?? []);
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setMessages([]);
    setSuggestions([]);
    setError("");
  }

  return (
    <>
      <Header
        title="AI Assistant"
        subtitle="Ask questions about your properties, tenants, rent and repairs. Answers come from your own data."
        action={
          <button className={`${btnGhost} flex items-center gap-2 disabled:opacity-50`} onClick={clear} disabled={messages.length === 0}>
            <Trash2 size={14} /> Clear chat
          </button>
        }
      />

      <div className="flex h-[calc(100vh-15rem)] min-h-105 flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4 md:p-6">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Sparkles size={22} />
              </span>
              <p className="font-medium">How can I help?</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                I can follow up on earlier questions, like "which of those owes the most?"
              </p>
              <div className="mt-4 flex max-w-xl flex-wrap justify-center gap-2">
                {starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm md:max-w-[70%] ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white"
                    : m.found === false
                    ? "bg-amber-50 text-amber-800"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {busy && <p className="text-sm text-slate-400">Thinking...</p>}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!busy && suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <form
          className="border-t border-slate-200 p-3 md:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <div className="flex gap-2">
            <input
              className={inputCls}
              placeholder="Ask about your data..."
              value={input}
              maxLength={500}
              autoFocus
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className={`${btnPrimary} flex items-center gap-2 disabled:opacity-50`} disabled={busy}>
              <Send size={14} /> Send
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            AI can make mistakes. It reads your data only and cannot change anything. Check important numbers.
          </p>
        </form>
      </div>
    </>
  );
}