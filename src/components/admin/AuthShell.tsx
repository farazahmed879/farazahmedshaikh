"use client";

import { motion } from "framer-motion";
import { CricketBall } from "@/components/site/cricket";

/** The centred card used by the sign-in, forgot-password and reset-password screens. */
export default function AuthShell({
  title,
  subtitle,
  onSubmit,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#03100a] px-4">
      <div className="absolute -top-40 -left-40 h-[500px] w-[500px] animate-aurora rounded-full bg-[#1d7a4a]/30 blur-3xl" />
      <div className="absolute -right-40 -bottom-40 h-[500px] w-[500px] animate-aurora rounded-full bg-amber/10 blur-3xl" />
      <motion.form
        onSubmit={onSubmit}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass relative w-full max-w-sm rounded-3xl p-8"
      >
        <div className="mb-8 text-center">
          <CricketBall className="mx-auto mb-4 h-12 w-12" />
          <h1 className="font-display text-3xl font-bold tracking-wide text-white uppercase">{title}</h1>
          <p className="mt-1 text-sm text-white/50">{subtitle}</p>
        </div>
        <div className="space-y-4">{children}</div>
        {footer && <div className="mt-6 text-center text-xs text-white/40">{footer}</div>}
      </motion.form>
    </div>
  );
}

export const authButtonCls =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-amber py-2.5 text-sm font-semibold text-[#03140d] transition hover:brightness-105 disabled:opacity-60";
