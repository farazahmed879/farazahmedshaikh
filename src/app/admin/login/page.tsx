"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { inputCls, PasswordInput, Spinner } from "@/components/admin/ui";
import AuthShell, { authButtonCls } from "@/components/admin/AuthShell";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reset") === "1") {
      setNotice("Password changed — sign in with your new password.");
    }
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      window.location.href = "/admin";
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError(body.error || "Login failed");
    setLoading(false);
  }

  return (
    <AuthShell
      title="Admin panel"
      subtitle="Sign in to manage your portfolio"
      onSubmit={onSubmit}
      footer={
        <a href="/" className="hover:text-white/70">
          ← Back to site
        </a>
      }
    >
      {notice && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">{notice}</p>}
      <input name="username" required autoComplete="username" placeholder="Username" className={inputCls} autoCapitalize="none" />
      <PasswordInput name="password" required autoComplete="current-password" placeholder="Password" />
      <div className="-mt-1 text-right">
        <Link href="/admin/forgot-password" className="text-xs text-white/50 hover:text-amber">
          Forgot password?
        </Link>
      </div>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      <button type="submit" disabled={loading} className={authButtonCls}>
        {loading && <Spinner />} Sign in
      </button>
    </AuthShell>
  );
}
