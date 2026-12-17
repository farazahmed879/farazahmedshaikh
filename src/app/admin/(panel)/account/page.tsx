"use client";

import { useEffect, useState } from "react";
import { Button, Card, PageHeader, PasswordInput, Spinner, api, inputCls, useToast } from "@/components/admin/ui";

export default function AccountPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [resetTo, setResetTo] = useState("");
  const [mailConfigured, setMailConfigured] = useState(false);
  const [testing, setTesting] = useState(false);
  const [isDefault, setIsDefault] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    api<{ username: string; isDefault: boolean; email: string; resetTo: string; mailConfigured: boolean }>("/api/admin/account")
      .then((a) => {
        setUsername(a.username);
        setEmail(a.email);
        setResetTo(a.resetTo);
        setMailConfigured(a.mailConfigured);
        setIsDefault(a.isDefault);
        setLoaded(true);
      })
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setError("");
    if (data.newPassword !== data.confirmPassword) {
      setError("New passwords don't match");
      return;
    }
    setSaving(true);
    try {
      await api("/api/admin/account", {
        method: "PUT",
        json: { currentPassword: data.currentPassword, username: data.username, email: data.email, newPassword: data.newPassword || undefined },
      });
      toast("Account updated");
      // Reload so the layout picks up the new username / clears the default-password warning.
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    try {
      const r = await api<{ to: string }>("/api/admin/test-email", { method: "POST" });
      toast(`Test email sent to ${r.to} — check your inbox`);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Inbox & account" title="Account & password" description="Change the username and password you use to sign in." />
      {!loaded ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <div className="grid max-w-4xl items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <form onSubmit={onSubmit} className="space-y-5">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-white/70">Username</span>
              <input name="username" defaultValue={username} required minLength={3} maxLength={50} autoCapitalize="none" autoComplete="username" className={inputCls} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-white/70">Recovery email</span>
              <input name="email" type="email" defaultValue={email} maxLength={200} autoComplete="email" placeholder={resetTo || "you@example.com"} className={inputCls} />
              <span className="mt-1.5 block text-xs text-white/40">Where &ldquo;Forgot password&rdquo; links are sent. Leave empty to use your public profile email.</span>
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-white/70">New password</span>
                <PasswordInput
                  name="newPassword"
                  minLength={8}
                  required={isDefault}
                  autoComplete="new-password"
                  placeholder={isDefault ? "Required" : "Leave blank to keep"}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-white/70">Confirm new password</span>
                <PasswordInput name="confirmPassword" autoComplete="new-password" />
              </label>
            </div>
            <p className="text-xs text-white/40">At least 8 characters. Changing your login signs out every other device.</p>
            <hr className="border-white/5" />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-white/70">Current password</span>
              <PasswordInput name="currentPassword" required autoComplete="current-password" />
            </label>
            {error && <p className="text-sm text-rose-400">{error}</p>}
            <Button type="submit" disabled={saving}>
              {saving && <Spinner />} Save changes
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="font-display text-xl font-bold tracking-wide uppercase">Email</h2>
          <p className={`mt-3 flex items-center gap-2 text-sm ${mailConfigured ? "text-emerald-300" : "text-amber"}`}>
            <span className={`h-2 w-2 rounded-full ${mailConfigured ? "bg-emerald-400" : "bg-amber"}`} />
            {mailConfigured ? "Connected" : "Not set up yet"}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/55">
            Used for &ldquo;Forgot password&rdquo; links and to forward contact-form messages to you.
          </p>
          <p className="mt-3 text-sm text-white/55">
            Reset links go to: <span className="text-white">{resetTo || "— no email set —"}</span>
          </p>
          {mailConfigured ? (
            <Button type="button" variant="ghost" className="mt-5" onClick={sendTest} disabled={testing}>
              {testing && <Spinner />} Send a test email
            </Button>
          ) : (
            <p className="mt-4 rounded-xl border border-white/[0.07] bg-black/20 p-3 text-xs leading-relaxed text-white/50">
              Add <code className="text-amber">SMTP_HOST</code>, <code className="text-amber">SMTP_PORT</code>, <code className="text-amber">SMTP_USER</code> and{" "}
              <code className="text-amber">SMTP_PASS</code> to the site&rsquo;s environment variables (Vercel → Settings → Environment Variables), then redeploy.
            </p>
          )}
        </Card>
        </div>
      )}
    </>
  );
}
