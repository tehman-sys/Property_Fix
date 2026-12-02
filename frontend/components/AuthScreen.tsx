"use client";

import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import { btnGhost, btnPrimary, inputCls } from "../lib/ui";
import { setToken } from "../lib/api";
import type { User } from "../lib/types";

const API = process.env.NEXT_PUBLIC_API_URL;

type Mode = "login" | "signup" | "check";

export function AuthScreen({ onAuthed }: { onAuthed: (u: User) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [pendingEmail, setPendingEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mode === "check") return;
    const values = Object.fromEntries(new FormData(e.currentTarget).entries());
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (data.needsVerification) {
        setPendingEmail(data.email ?? String(values.email ?? ""));
        if (mode === "signup") {
          setNotice(data.emailSent === false ? "We couldn't send the email. Click Resend to try again." : "");
          setCooldown(data.emailSent === false ? 0 : 60);
        } else {
          setNotice("Your email isn't verified yet. We can send you a new link.");
          setCooldown(0);
        }
        setMode("check");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      setToken(data.token);
      onAuthed(data.user);
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/auth/resend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not resend");
        return;
      }
      setNotice(data.message ?? "A new link is on its way.");
      setCooldown(60);
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  if (mode === "check") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
        <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <MailCheck size={24} />
          </span>
          <p className="text-lg font-semibold">Check your email</p>
          <p className="mt-2 text-sm text-slate-600">
            We sent a verification link to <span className="font-medium">{pendingEmail}</span>. Click it to activate your
            account. It can take a minute, and it may land in spam. The link works for 24 hours.
          </p>
          {notice && <p className="mt-3 text-sm text-slate-700">{notice}</p>}
          {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
          <button
            type="button"
            className={`${btnPrimary} mt-5 w-full disabled:opacity-50`}
            disabled={busy || cooldown > 0}
            onClick={resend}
          >
            {busy ? "Please wait..." : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
          </button>
          <button
            type="button"
            className={`${btnGhost} mt-3 w-full`}
            onClick={() => {
              setMode("login");
              setError("");
              setNotice("");
            }}
          >
            Back to log in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-lg font-semibold tracking-tight">PropertyFix</p>
        <p className="mb-5 mt-1 text-sm text-slate-500">
          {mode === "login" ? "Log in to your account." : "Create your account."}
        </p>
        <div className="space-y-3">
          {mode === "signup" && (
            <label className="block text-sm">
              <span className="mb-1 block text-slate-600">Full name</span>
              <input name="name" required className={inputCls} />
            </label>
          )}
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600">Email</span>
            <input name="email" type="email" required className={inputCls} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-slate-600">Password</span>
            <input name="password" type="password" required minLength={6} className={inputCls} />
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className={`${btnPrimary} mt-5 w-full disabled:opacity-50`}>
          {busy ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
        </button>
        <button
          type="button"
          className="mt-3 w-full text-center text-sm text-slate-500 hover:underline"
          onClick={() => {
            setError("");
            setMode(mode === "login" ? "signup" : "login");
          }}
        >
          {mode === "login" ? "No account? Sign up" : "Already have an account? Log in"}
        </button>
      </form>
    </div>
  );
}