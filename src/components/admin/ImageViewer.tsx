"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineDownload, HiOutlineExternalLink, HiOutlineX } from "react-icons/hi";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

/** The file name to save as: the original upload name if the server sends it, else one made from the URL. */
function fileName(url: string, res: Response, type: string) {
  const header = res.headers.get("content-disposition")?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1];
  if (header) {
    try {
      return decodeURIComponent(header);
    } catch {
      return header;
    }
  }
  const last = new URL(url, location.href).pathname.split("/").filter(Boolean).pop() || "image";
  return /\.[a-z0-9]{2,5}$/i.test(last) ? last : `${last}.${EXT[type] ?? "bin"}`;
}

/**
 * Saves a file to the computer. Uploaded files (same site) always work; an image on another site may
 * refuse to be fetched, and then it opens in a new tab instead, where it can be saved by hand.
 */
export async function downloadFile(url: string): Promise<"saved" | "opened"> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName(url, res, blob.type);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
    return "saved";
  } catch {
    window.open(url, "_blank", "noopener");
    return "opened";
  }
}

/** Full-screen view of one image, with download, open-in-new-tab and arrows between several. */
export default function ImageViewer({ images, start = 0, onClose }: { images: string[]; start?: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const many = images.length > 1;
  const url = images[Math.min(i, images.length - 1)];
  const go = (step: number) => setI((n) => (n + step + images.length) % images.length);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (many && e.key === "ArrowLeft") go(-1);
      if (many && e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }); // re-bound every render so `go` sees the latest count

  async function download() {
    setBusy(true);
    const how = await downloadFile(url);
    setBusy(false);
    setNote(how === "opened" ? "That site doesn't allow direct downloads — it opened in a new tab; right-click the image → Save image as." : "");
  }

  if (!url) return null;
  const btn = "flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white/85 backdrop-blur transition hover:bg-white/15 hover:text-white";

  return createPortal(
    <div role="dialog" aria-modal aria-label="Image preview" className="fixed inset-0 z-[120] flex flex-col bg-black/90 text-white" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex items-center gap-2 p-3 sm:p-4">
        {many && (
          <span className="mr-auto rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs text-white/70">
            {i + 1} / {images.length}
          </span>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={download} disabled={busy} className={btn}>
            <HiOutlineDownload className="h-4 w-4" /> {busy ? "Downloading…" : "Download"}
          </button>
          <a href={url} target="_blank" rel="noopener" className={btn}>
            <HiOutlineExternalLink className="h-4 w-4" /> <span className="hidden sm:inline">Open in new tab</span>
          </a>
          <button type="button" onClick={onClose} className={btn} aria-label="Close (Esc)" title="Close (Esc)">
            <HiOutlineX className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-16" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={url} src={url} alt="" className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${btn} absolute top-1/2 left-2 -translate-y-1/2 !px-2 sm:left-4`}>
              <HiOutlineChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${btn} absolute top-1/2 right-2 -translate-y-1/2 !px-2 sm:right-4`}>
              <HiOutlineChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
      {note && <p className="px-4 pb-4 text-center text-sm text-amber">{note}</p>}
    </div>,
    document.body
  );
}
