"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, Trash2, X } from "lucide-react";
import { authFetch } from "../lib/api";
import { btnGhost, btnPrimary, inputCls } from "../lib/ui";

const API = process.env.NEXT_PUBLIC_API_URL;

type Msg = { role: "user" | "assistant"; content: string; found?: boolean };

const starters = [
  "Who hasn't paid this month?",
  "Which unit has the most repairs?",
  "Which leases end soon?",
];

export function AssistantPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function send(text: string) {
    const q = text.trim();
    if (q.length < 2 || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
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
      const reply: Msg = { role: "assistant", content: data.answer, found: data.found };
      setMessages((all) => [...all, reply].slice(-40));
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
      {open && <div className="fixed inset-0 z-40 bg-slate-900/30" onClick={onClose} />}
      <aside
        aria-hidden={!open}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white text-slate-900 shadow-xl transition-transform duration-200 ${
          open ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <p className="flex items-center gap-2 font-semibold">
            <Sparkles size={18} className="text-indigo-600" /> AI Assistant
          </p>
          <div className="flex items-center gap-1">
            <button className={`${btnGhost} flex items-center gap-1`} onClick={clear} disabled={messages.length === 0}>
              <Trash2 size={14} /> Clear
            </button>
            <button aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="text-sm text-slate-600">
              <p>Ask anything about your properties, tenants, rent and repairs. I answer from your own data and can follow up on earlier questions.</p>
              <div className="mt-3 flex flex-wrap gap-2">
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
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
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
          <div ref={endRef} />
        </div>

        <form
          className="border-t border-slate-200 p-3"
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
              disabled={!open}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className={`${btnPrimary} flex items-center gap-2 disabled:opacity-50`} disabled={busy || !open}>
              <Send size={14} />
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            AI can make mistakes. It reads your data only and cannot change anything. Check important numbers.
          </p>
        </form>
      </aside>
    </>
  );
}