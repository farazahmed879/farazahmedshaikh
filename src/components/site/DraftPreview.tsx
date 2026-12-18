"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Present only in draft mode (an admin previewing from the site builder).
 * - Inside the builder's preview frame it listens for "refresh" messages and re-renders the page with the
 *   latest draft, in place: no reload, so scroll position and animations stay put.
 * - Opened directly in a tab it shows a small bar, so unpublished changes are never mistaken for the live site.
 */
export default function DraftPreview({ hasDraft }: { hasDraft: boolean }) {
  const router = useRouter();
  const [inBuilder, setInBuilder] = useState(true);

  useEffect(() => {
    setInBuilder(window.self !== window.top);
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "builder:refresh") router.refresh();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  if (inBuilder || !hasDraft) return null;
  const exit = `/api/admin/preview?path=${encodeURIComponent(typeof window === "undefined" ? "/" : window.location.pathname)}`;
  return (
    <div className="fixed inset-x-0 bottom-0 z-[90] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t-2 border-pitch-950 bg-amber px-4 py-2 text-sm font-semibold text-pitch-950">
      <span>Preview — you&apos;re seeing unpublished changes. Visitors still see the published site.</span>
      <span className="flex gap-3">
        <a href="/admin/builder" className="underline underline-offset-2">
          Back to the builder
        </a>
        <a href={exit} className="underline underline-offset-2">
          Exit preview
        </a>
      </span>
    </div>
  );
}
