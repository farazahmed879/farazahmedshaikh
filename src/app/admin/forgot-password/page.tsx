"use client";

import Link from "next/link";
import { useState } from "react";
import { inputCls, Spinner } from "@/components/admin/ui";
import AuthShell, { authButtonCls } from "@/components/admin/AuthShell";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const identifier = String(new FormData(e.currentTarget).get("identifier") ?? "");
    const res = await fetch("/api/auth/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) setSent(body.message || "If that matches the admin account, a reset link is on its way.");
    else setError(body.error || "Something went wrong. Please try again.");
    setLoading(false);
  }

  return (
    <AuthShell
      title="Forgot password"
      subtitle="We'll email you a link to choose a new one"
      onSubmit={sent ? (e) => e.preventDefault() : onSubmit}
      footer={
        <Link href="/admin/login" className="hover:text-white/70">
          ← Back to sign in
        </Link>
      }
    >
      {sent ? (
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm leading-relaxed text-emerald-100">
          {sent}
          <span className="mt-2 block text-emerald-200/70">The link works once and expires in 30 minutes.</span>
        </p>
      ) : (
        <>
          <input name="identifier" required autoFocus autoComplete="username" autoCapitalize="none" placeholder="Username or recovery email" className={inputCls} />
          {error && <p className="text-sm text-rose-400">{error}</p>}
          <button type="submit" disabled={loading} className={authButtonCls}>
            {loading && <Spinner />} Send reset link
          </button>
        </>
      )}
    </AuthShell>
  );
}
