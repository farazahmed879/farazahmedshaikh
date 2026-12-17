import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ToastProvider } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Site builder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The builder takes the whole screen, so it sits outside the admin panel's sidebar layout. */
export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  if (!(await getSession())) redirect("/admin/login");
  return <ToastProvider>{children}</ToastProvider>;
}
