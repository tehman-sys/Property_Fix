"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { btnPrimary } from "../../lib/ui";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function VerifyPage() {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");
  const started = useRef(false);

  useEffect(() => {
    // React dev mode runs effects twice. The token is one-time, so the second call would fail. Guard it.
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setState("error");
      setMessage("This link is missing its token.");
      return;
    }
    fetch(`${API}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setState("ok");
        } else {
          setState("error");
          setMessage(data.error ?? "Could not verify your email.");
        }
      })
      .catch(() => {
        setState("error");
        setMessage("Could not reach the server.");
      });
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 text-center">
        {state === "loading" && <p className="text-sm text-slate-600">Verifying your email...</p>}
        {state === "ok" && (
          <>
            <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
            <p className="mt-3 text-lg font-semibold">Email verified</p>
            <p className="mt-1 text-sm text-slate-600">Your account is active. You can log in now.</p>
            <a href="/" className={`${btnPrimary} mt-5 inline-block w-full`}>Go to log in</a>
          </>
        )}
        {state === "error" && (
          <>
            <XCircle size={36} className="mx-auto text-rose-600" />
            <p className="mt-3 text-lg font-semibold">Couldn&apos;t verify</p>
            <p className="mt-1 text-sm text-slate-600">{message}</p>
            <a href="/" className={`${btnPrimary} mt-5 inline-block w-full`}>Back to log in</a>
          </>
        )}
      </div>
    </div>
  );
}