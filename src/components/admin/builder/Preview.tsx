"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Device = "desktop" | "tablet" | "mobile";
export const DEVICE_WIDTH: Record<Device, number> = { desktop: 1440, tablet: 834, mobile: 390 };

type Props = {
  path: string;
  device: Device;
  /** "fit" scales the device to the available space; a number is a fixed zoom. */
  zoom: "fit" | number;
  /** "select" turns clicks into section picks; "interact" lets the site work normally. */
  mode: "select" | "interact";
  /** Bump to re-render the page in place with the latest draft (no reload). */
  refreshKey: number;
  /** Bump to reload the page (keeping the scroll position), e.g. after saving. */
  reloadKey: number;
  /** Section ids to outline; with `scroll`, the first existing one is scrolled into view. */
  focus: { anchors: string[]; item?: string; itemLabel?: string; scroll: boolean; n: number };
  /** Section id → label shown on the outline badge. */
  labels: Record<string, string>;
  /** Unsaved theme CSS, applied instantly on top of the page's saved theme. */
  themeCss: string;
  /** A click in the preview: the section, and the list item inside it if one was clicked. */
  onPick: (sectionId: string, itemId?: string) => void;
  onNavigate: (path: string) => void;
  onScale?: (scale: number) => void;
};

type Box = { id: string; label?: string; top: number; left: number; width: number; height: number };

/**
 * The live site in a scaled iframe. It's the same origin, so the builder can read the page: turn clicks
 * into section picks and swap in an unsaved theme without reloading. Hover and selection outlines are
 * drawn on top of the iframe rather than inside it, so the page's own elements are never touched
 * (changing them would clash with React taking over the server-rendered page).
 */
export default function Preview({ path, device, zoom, mode, reloadKey, refreshKey, focus, labels, themeCss, onPick, onNavigate, onScale }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<Box | null>(null);
  const [selected, setSelected] = useState<Box | null>(null);
  const restoreScroll = useRef<number | null>(null);
  const hoverEl = useRef<Element | null>(null);
  const selectedEl = useRef<Element | null>(null);
  const selectedLabel = useRef<string | undefined>(undefined);

  // the latest props, for the listeners attached inside the iframe
  const live = useRef({ mode, themeCss, focus, onPick, onNavigate });
  live.current = { mode, themeCss, focus, onPick, onNavigate };

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const doc = () => {
    try {
      return frameRef.current?.contentDocument ?? null;
    } catch {
      return null;
    }
  };

  /** A `<style id>` in the page's head (React leaves extra head styles alone). */
  const headStyle = (id: string, css: string) => {
    const d = doc();
    if (!d?.head) return;
    let el = d.getElementById(id) as HTMLStyleElement | null;
    if (!el) {
      el = d.createElement("style");
      el.id = id;
      d.head.appendChild(el);
    }
    el.textContent = css;
  };
  // `html:root` outranks the page's own `:root` theme block, wherever that sits in the document
  const applyTheme = () => headStyle("__b-theme", live.current.themeCss.replaceAll(":root", "html:root"));
  const applyMode = () => headStyle("__b-mode", live.current.mode === "select" ? "html, html * { cursor: pointer !important; }" : "");

  const measure = (el: Element | null, label?: string): Box | null => {
    if (!el?.isConnected) return null;
    const r = el.getBoundingClientRect();
    return { id: el.id, label, top: r.top, left: r.left, width: r.width, height: r.height };
  };
  /** Finds the selected section (or item) on the page; again after a refresh, which may swap the elements. */
  const locate = () => {
    const d = doc();
    const { anchors, item, itemLabel } = live.current.focus;
    const section = d ? (anchors.map((id) => d.getElementById(id)).find(Boolean) ?? null) : null;
    // a single project / job / skill category, when it's on the page (it may be filtered out or behind "show more")
    const itemEl = item ? section?.querySelector(`[data-item="${CSS.escape(item)}"]`) : null;
    selectedEl.current = itemEl ?? section;
    selectedLabel.current = itemEl ? itemLabel : undefined;
    return !!itemEl;
  };
  const remeasure = () => {
    if (hoverEl.current && !hoverEl.current.isConnected) hoverEl.current = null;
    if (!selectedEl.current?.isConnected) locate();
    setHover(measure(hoverEl.current));
    setSelected(measure(selectedEl.current, selectedLabel.current));
  };

  const applyFocus = (scroll: boolean) => {
    const isItem = locate();
    if (selectedEl.current && scroll) selectedEl.current.scrollIntoView({ behavior: "smooth", block: isItem ? "center" : "start" });
    remeasure();
    // smooth scrolling and the scroll-in (fade/flip) animations move things for a moment: measure again after
    for (const ms of [400, 900, 1600]) setTimeout(remeasure, ms);
  };

  // Wire up the page every time it (re)loads.
  function onLoad() {
    const d = doc();
    const win = frameRef.current?.contentWindow;
    if (d?.URL === "about:blank") return; // the empty frame before the first page arrives
    setLoading(false);
    hoverEl.current = selectedEl.current = null;
    if (!d || !win) return remeasure(); // a page on another site (opened in interact mode): nothing to wire up

    applyTheme();
    applyMode();

    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(remeasure);
    };
    win.addEventListener("scroll", later, { passive: true });
    win.addEventListener("resize", later);
    d.addEventListener("mouseover", (e) => {
      const s = live.current.mode === "select" ? ((e.target as Element)?.closest?.("section[id]") ?? null) : null;
      if (s === hoverEl.current) return;
      hoverEl.current = s;
      later();
    });
    d.addEventListener("mouseleave", () => {
      hoverEl.current = null;
      later();
    });
    // capture phase, so the site's own links and buttons never see the click in select mode
    const pick = (e: Event) => {
      if (live.current.mode !== "select") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.type !== "click") return;
      const s = (e.target as Element)?.closest?.("section[id]");
      const item = (e.target as Element)?.closest?.("[data-item]");
      if (s) live.current.onPick(s.id, item && s.contains(item) ? (item.getAttribute("data-item") ?? undefined) : undefined);
    };
    d.addEventListener("click", pick, true);
    d.addEventListener("submit", pick, true);

    if (restoreScroll.current !== null) {
      win.scrollTo(0, restoreScroll.current);
      restoreScroll.current = null;
      applyFocus(false);
    } else {
      applyFocus(live.current.focus.anchors.length > 0);
    }
    // sections that animate in or load images change size for a moment after load
    setTimeout(remeasure, 800);
    live.current.onNavigate(win.location.pathname);
  }

  // Load a different page, unless the iframe is already showing it (the visitor clicked through to it).
  // `src` is React state, set after mount: setting it twice (React runs effects twice in development)
  // is then a no-op, whereas assigning frame.src twice aborted the first load.
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const win = frameRef.current?.contentWindow;
    let current = "";
    try {
      current = win?.location.pathname ?? "";
    } catch {}
    if (current === path) return;
    setLoading(true);
    if (src !== path) setSrc(path);
    else win?.location.replace(path); // same src, but the visitor had clicked away to another page
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  const firstReload = useRef(true);
  useEffect(() => {
    if (firstReload.current) {
      firstReload.current = false;
      return;
    }
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    restoreScroll.current = win.scrollY;
    setLoading(true);
    win.location.reload();
  }, [reloadKey]);

  // a new draft was saved: the page (in draft mode) re-renders itself with it, then the outlines follow
  useEffect(() => {
    if (!refreshKey) return;
    try {
      frameRef.current?.contentWindow?.postMessage({ type: "builder:refresh" }, window.location.origin);
    } catch {}
    for (const ms of [300, 800, 1500]) setTimeout(remeasure, ms);
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(applyTheme, [themeCss]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    applyMode();
    if (mode === "interact") {
      hoverEl.current = null;
      remeasure();
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => applyFocus(focus.scroll), [focus.n]); // eslint-disable-line react-hooks/exhaustive-deps
  // the page reflows when the device width changes
  useEffect(() => {
    const t = setTimeout(remeasure, 300);
    return () => clearTimeout(t);
  }, [device]); // eslint-disable-line react-hooks/exhaustive-deps

  const pad = 32;
  const width = DEVICE_WIDTH[device];
  const scale = zoom === "fit" ? Math.min(1, Math.max(0.2, (box.w - pad) / width)) : zoom;
  const height = Math.max(200, (box.h - pad) / scale);

  useEffect(() => onScale?.(scale), [scale, onScale]);

  const outline = (b: Box, kind: "hover" | "selected") => (
    <div
      key={kind}
      aria-hidden
      className={`pointer-events-none absolute ${kind === "selected" ? "border-[3px] border-[#22c55e]" : "border-2 border-dashed border-[#60a5fa]"}`}
      style={{ top: b.top, left: b.left, width: b.width, height: b.height }}
    >
      <span
        className={`absolute top-0 left-0 rounded-br-lg px-2.5 py-1.5 font-sans font-semibold whitespace-nowrap ${kind === "selected" ? "bg-[#22c55e] text-[#03140d]" : "bg-[#3b82f6] text-white"}`}
        style={{ fontSize: 12 / scale }}
      >
        {b.label ?? labels[b.id] ?? b.id}
      </span>
    </div>
  );

  return (
    <div ref={boxRef} className="relative h-full w-full overflow-auto">
      <div className="mx-auto my-4" style={{ width: width * scale, height: height * scale }}>
        <div
          className={`relative origin-top-left overflow-hidden bg-[#03140d] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 ${device === "desktop" ? "rounded-md" : "rounded-[22px]"}`}
          style={{ width, height, transform: `scale(${scale})` }}
        >
          <iframe ref={frameRef} src={src} title="Live site preview" onLoad={onLoad} className="h-full w-full border-0" />
          {selected && outline(selected, "selected")}
          {hover && (hover.id !== selected?.id || !!selected?.label) && mode === "select" && outline(hover, "hover")}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-white" style={{ transform: `scale(${1 / scale})` }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
