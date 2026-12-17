"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PasswordInput, Spinner } from "@/components/admin/ui";
import AuthShell, { authButtonCls } from "@/components/admin/AuthShell";

export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setError("");
    if (data.password !== data.confirm) {
      setError("The two passwords don't match");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: data.password }),
    });
    if (res.ok) {
      window.location.href = "/admin/login?reset=1";
      return;
    }
    const body = await res.json().catch(() => ({}));
    setError(body.error || "Could not reset the password");
    setLoading(false);
  }

  const missing = token === "";
  return (
    <AuthShell
      title="New password"
      subtitle="Choose a new password for the admin panel"
      onSubmit={missing ? (e) => e.preventDefault() : onSubmit}
      footer={
        <Link href="/admin/login" className="hover:text-white/70">
          ← Back to sign in
        </Link>
      }
    >
      {missing ? (
        <p className="text-sm text-rose-300">
          This page needs the link from your reset email.{" "}
          <Link href="/admin/forgot-password" className="underline hover:text-white">
            Request a new link
          </Link>
          .
        </p>
      ) : (
        <>
          <PasswordInput name="password" required minLength={8} autoFocus autoComplete="new-password" placeholder="New password (8+ characters)" />
          <PasswordInput name="confirm" required minLength={8} autoComplete="new-password" placeholder="Confirm new password" />
          {error && (
            <p className="text-sm text-rose-400">
              {error}{" "}
              {error.includes("expired") && (
                <Link href="/admin/forgot-password" className="underline hover:text-white">
                  Request a new link
                </Link>
              )}
            </p>
          )}
          <button type="submit" disabled={loading || token === null} className={authButtonCls}>
            {loading && <Spinner />} Save new password
          </button>
          <p className="text-xs text-white/40">Saving signs you out on every device.</p>
        </>
      )}
    </AuthShell>
  );
}
