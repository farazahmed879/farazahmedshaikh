"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HiOutlineAdjustments,
  HiOutlineArrowDown,
  HiOutlineArrowLeft,
  HiOutlineArrowUp,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineCursorClick,
  HiOutlineDesktopComputer,
  HiOutlineDeviceMobile,
  HiOutlineDeviceTablet,
  HiOutlineDocumentText,
  HiOutlineExternalLink,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineHand,
  HiOutlinePlus,
  HiOutlineRefresh,
  HiOutlineTrash,
  HiOutlineViewBoards,
  HiOutlineZoomIn,
  HiOutlineZoomOut,
} from "react-icons/hi";
import { Button, Spinner, api, useToast } from "../ui";
import { FieldsForm } from "../fields";
import AppearanceForm, { HEX } from "../AppearanceForm";
import { COLLECTIONS, cleanProfile, cleanStory, withPhotos, type CollectionKey, type Item } from "../editorConfig";
import { PAGES, pageForPath, type PageKey, type SectionDef } from "./outline";
import Preview, { type Device } from "./Preview";
import { CricketBall } from "@/components/site/cricket";
import { defaultSettings, sanitizeSettings, settingsCss, type SiteSettings } from "@/lib/settings";
import type { Profile, Story } from "@/lib/types";
import type { Draft } from "@/lib/content";

type Sel = { type: "page" } | { type: "section"; id: string } | { type: "item"; collection: CollectionKey; id: string };
type Lists = Record<CollectionKey, Item[]>;

const ZOOMS = [0.5, 0.75, 0.9, 1];
/** Short type badges for fields in the section tree. */
const FIELD_TAG: Record<string, string> = {
  text: "T",
  textarea: "¶",
  email: "@",
  url: "URL",
  number: "#",
  boolean: "ON",
  toggles: "ON",
  image: "IMG",
  images: "IMG",
  file: "FILE",
  tags: "TAG",
  lines: "≡",
  list: "LIST",
  skills: "LIST",
  socials: "LINK",
  stats: "#",
  range: "↔",
};
const isNew = (id?: string) => !id || id.startsWith("new-");

/**
 * The visual site builder: the section tree on the left, the live site in the middle and an inspector
 * for whatever is selected on the right. Edits are kept here until Save, which writes everything that
 * changed and reloads the preview. Theme colours preview instantly, before saving.
 */
export default function Builder() {
  const toast = useToast();
  const [page, setPage] = useState<PageKey>("home");
  const def = PAGES[page];

  const [profile, setProfile] = useState<Profile | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const [sel, setSel] = useState<Sel>({ type: "page" });
  const [tab, setTab] = useState<"content" | "style">("content");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState<{ anchors: string[]; item?: string; itemLabel?: string; scroll: boolean; n: number }>({ anchors: [], scroll: false, n: 0 });

  const [device, setDevice] = useState<Device>("desktop");
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<"select" | "interact">("select");
  const [reloadKey, setReloadKey] = useState(0);
  /** Bumped after each draft save: the preview re-renders in place with the new draft. */
  const [refreshKey, setRefreshKey] = useState(0);
  const [previewOn, setPreviewOn] = useState(false);
  const [draftState, setDraftState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);

  useEffect(() => {
    // small screens start with the preview alone; the panels slide over it
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      setShowLeft(false);
      setShowRight(false);
    }
    (async () => {
      try {
        // draft mode for this browser: the preview frame then shows the draft instead of the published site
        await api("/api/admin/preview", { method: "POST" });
        setPreviewOn(true);
        // a draft that can't be read must not lock the builder: start from the published site instead
        const draft = await api<Draft | null>("/api/admin/draft").catch((e: Error) => {
          toast(`Couldn't load your saved draft (${e.message}) — showing the published site`, "error");
          return null;
        });
        if (draft?.dirty?.length) {
          setProfile(withPhotos(draft.profile));
          setStory(draft.story);
          setSettings(draft.settings);
          setLists(draft.lists as unknown as Lists);
          setDirty(new Set(draft.dirty));
          setDraftState("saved");
          toast("Restored your unpublished changes");
        } else {
          await loadPublished();
        }
      } catch (e) {
        toast((e as Error).message, "error");
      }
    })();
  }, [toast]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Loads what's live on the site right now. */
  async function loadPublished() {
    const [p, s, st, experiences, projects, skills] = await Promise.all([
      api<Profile>("/api/admin/profile"),
      api<Story>("/api/admin/story"),
      api<SiteSettings>("/api/admin/settings"),
      api<Item[]>("/api/admin/collections/experiences"),
      api<Item[]>("/api/admin/collections/projects"),
      api<Item[]>("/api/admin/collections/skills"),
    ]);
    setProfile(withPhotos(p));
    setStory(s);
    setSettings(st);
    setLists({ experiences, projects, skills });
  }

  const ready = !!(profile && story && settings && lists);
  const mark = (key: string) => setDirty((d) => new Set(d).add(key));

  /* ---------- selection ---------- */

  const sectionById = (id: string) => def.sections.find((s) => s.id === id);
  const listsRef = useRef(lists);
  listsRef.current = lists;
  const itemLabel = (col: CollectionKey, id: string) => {
    const item = listsRef.current?.[col].find((x) => x.id === id);
    return item ? String(item[COLLECTIONS[col].primary] || "Untitled") : undefined;
  };

  /** Opens a section in the tree (closing the others) and brings the inspector into view. */
  const reveal = (s: SectionDef) => {
    setOpen({ [s.id]: true });
    setShowRight(true);
  };

  const selectPage = () => {
    setSel({ type: "page" });
    setFocus((f) => ({ anchors: [], scroll: false, n: f.n + 1 }));
    setShowRight(true);
  };
  const selectSection = (s: SectionDef, scroll = true) => {
    setSel({ type: "section", id: s.id });
    setFocus((f) => ({ anchors: s.anchors, scroll, n: f.n + 1 }));
    reveal(s);
  };
  const selectItem = (s: SectionDef, id: string, scroll = true) => {
    setSel({ type: "item", collection: s.collection!, id });
    setFocus((f) => ({ anchors: s.anchors, item: id, itemLabel: itemLabel(s.collection!, id), scroll, n: f.n + 1 }));
    reveal(s);
  };

  // Jump to one field in the inspector: scroll it into view, put the cursor in it and flash it.
  const inspectorRef = useRef<HTMLFieldSetElement>(null);
  const [fieldFocus, setFieldFocus] = useState({ name: "", n: 0 });
  const selectField = (s: SectionDef, name: string) => {
    if (!(sel.type === "section" && sel.id === s.id)) selectSection(s);
    setFieldFocus((f) => ({ name, n: f.n + 1 }));
  };
  useEffect(() => {
    if (!fieldFocus.name) return;
    const t = setTimeout(() => {
      const el = inspectorRef.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(fieldFocus.name)}"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.querySelector<HTMLElement>("input:not([type=file]), textarea, select")?.focus({ preventScroll: true });
      el.classList.add("ring-2", "ring-amber/60", "ring-offset-4", "ring-offset-[#04150e]");
      setTimeout(() => el.classList.remove("ring-2", "ring-amber/60", "ring-offset-4", "ring-offset-[#04150e]"), 1400);
    }, 60);
    return () => clearTimeout(t);
  }, [fieldFocus]);

  const switchPage = (key: PageKey) => {
    if (key === page) return;
    setPage(key);
    setSel({ type: "page" });
    setTab("content");
    setOpen({});
    setFocus((f) => ({ anchors: [], scroll: false, n: f.n + 1 }));
  };

  // A click in the preview: open that section — or the single project / job / skill category clicked.
  const onPick = useCallback(
    (anchor: string, itemId?: string) => {
      const s = PAGES[page].sections.find((x) => x.anchors.includes(anchor));
      if (!s) return;
      const col = s.collection;
      if (col && itemId && listsRef.current?.[col].some((x) => x.id === itemId)) {
        setSel({ type: "item", collection: col, id: itemId });
        setFocus((f) => ({ anchors: s.anchors, item: itemId, itemLabel: itemLabel(col, itemId), scroll: false, n: f.n + 1 }));
      } else {
        setSel({ type: "section", id: s.id });
        setFocus((f) => ({ anchors: s.anchors, scroll: false, n: f.n + 1 }));
      }
      setOpen({ [s.id]: true });
      setShowRight(true);
    },
    [page] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const onNavigate = useCallback(
    (path: string) => {
      const key = pageForPath(path);
      if (key && key !== page) {
        setPage(key);
        setSel({ type: "page" });
      }
    },
    [page]
  );

  /* ---------- edits ---------- */

  const editProfile = (p: Profile) => {
    setProfile(p);
    mark("profile");
  };
  const editStory = (s: Story) => {
    setStory(s);
    mark("story");
  };
  const editSettings = (s: SiteSettings) => {
    setSettings(s);
    mark("settings");
  };
  const editItem = (col: CollectionKey, item: Item) => {
    setLists((l) => l && { ...l, [col]: l[col].map((x) => (x.id === item.id ? item : x)) });
    mark(`item:${col}:${item.id}`);
  };
  const toggleVisible = (key: NonNullable<SectionDef["visKey"]>) => profile && editProfile({ ...profile, sections: { ...profile.sections, [key]: !profile.sections[key] } });

  const addItem = (s: SectionDef) => {
    const col = s.collection!;
    const id = `new-${Date.now()}`;
    setLists((l) => l && { ...l, [col]: [...l[col], { ...structuredClone(COLLECTIONS[col].empty), id }] });
    mark(`item:${col}:${id}`);
    mark(`order:${col}`);
    selectItem(s, id);
    setShowRight(true);
  };

  const moveItem = (col: CollectionKey, id: string, step: -1 | 1) => {
    setLists((l) => {
      if (!l) return l;
      const list = [...l[col]];
      const i = list.findIndex((x) => x.id === id);
      const j = i + step;
      if (i < 0 || j < 0 || j >= list.length) return l;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...l, [col]: list };
    });
    mark(`order:${col}`);
  };

  async function deleteItem(s: SectionDef, item: Item) {
    const col = s.collection!;
    const cfg = COLLECTIONS[col];
    // deleting is part of the draft too: it leaves the preview now and the live site when published
    if (!isNew(item.id) && !confirm(`Remove "${item[cfg.primary] || "Untitled"}"? It disappears from the preview now, and from your live site when you publish.`)) return;
    setLists((l) => l && { ...l, [col]: l[col].filter((x) => x.id !== item.id) });
    setDirty((d) => {
      const n = new Set(d);
      n.delete(`item:${col}:${item.id}`);
      if (!isNew(item.id)) n.add(`delete:${col}:${item.id}`);
      return n;
    });
    selectSection(s, false);
  }

  /* ---------- draft: saved automatically, shown in the preview ---------- */

  const draftTimer = useRef<number | undefined>(undefined);
  const draftSeq = useRef(0);
  const draftSaving = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (!ready || saving || dirty.size === 0) return;
    setDraftState("saving");
    window.clearTimeout(draftTimer.current);
    const seq = ++draftSeq.current;
    draftTimer.current = window.setTimeout(() => {
      draftSaving.current = api("/api/admin/draft", { method: "PUT", json: { profile, story, settings, lists, dirty: [...dirty] } })
        .then(() => {
          if (seq !== draftSeq.current) return; // a newer edit is on its way
          setDraftState("saved");
          setRefreshKey((k) => k + 1);
        })
        .catch(() => seq === draftSeq.current && setDraftState("error"));
    }, 450);
  }, [profile, story, settings, lists, dirty, ready, saving]);

  /** Stops any pending draft save, and waits for one that's already on its way. */
  async function settleDraft() {
    window.clearTimeout(draftTimer.current);
    draftSeq.current++;
    await draftSaving.current.catch(() => {});
  }

  async function discard() {
    if (!confirm("Discard all unpublished changes? The builder and preview go back to what's live on your site.")) return;
    setSaving(true);
    try {
      await settleDraft();
      await api("/api/admin/draft", { method: "DELETE" });
      setDirty(new Set());
      await loadPublished();
      setDraftState("idle");
      setReloadKey((k) => k + 1);
      toast("Changes discarded");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  /* ---------- publish: write the draft to the live site ---------- */

  async function save() {
    if (!ready || saving || dirty.size === 0) return;
    if (dirty.has("settings") && !HEX.test(settings!.accent)) {
      setSel({ type: "page" });
      setTab("style");
      return toast("Highlight colour must be a hex code like #ffb020", "error");
    }
    for (const col of Object.keys(COLLECTIONS) as CollectionKey[]) {
      const cfg = COLLECTIONS[col];
      const missing = lists![col].find((x) => dirty.has(`item:${col}:${x.id}`) && !String(x[cfg.primary] ?? "").trim());
      if (missing) {
        const s = PAGES.home.sections.find((x) => x.collection === col)!;
        switchPage("home");
        selectItem(s, missing.id!);
        return toast(`Fill in the ${cfg.singular.toLowerCase()}'s ${cfg.fields.find((f) => f.name === cfg.primary)?.label.toLowerCase() ?? "name"} first`, "error");
      }
    }

    setSaving(true);
    await settleDraft();
    const done = new Set<string>();
    try {
      for (const key of dirty) {
        if (!key.startsWith("delete:")) continue;
        const [, col, id] = key.split(":");
        await api(`/api/admin/collections/${col}/${id}`, { method: "DELETE" }).catch((e: Error) => {
          if (!/not found/i.test(e.message)) throw e; // already gone is fine
        });
        done.add(key);
      }
      if (dirty.has("profile")) {
        setProfile(withPhotos(await api<Profile>("/api/admin/profile", { method: "PUT", json: cleanProfile(profile!) })));
        done.add("profile");
      }
      if (dirty.has("story")) {
        setStory(await api<Story>("/api/admin/story", { method: "PUT", json: cleanStory(story!) }));
        done.add("story");
      }
      if (dirty.has("settings")) {
        setSettings(await api<SiteSettings>("/api/admin/settings", { method: "PUT", json: settings }));
        done.add("settings");
      }
      for (const col of Object.keys(COLLECTIONS) as CollectionKey[]) {
        const base = `/api/admin/collections/${col}`;
        const list = [...lists![col]];
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const key = `item:${col}:${item.id}`;
          if (!dirty.has(key)) continue;
          const { id, ...body } = item;
          const saved = isNew(id) ? await api<Item>(base, { method: "POST", json: body }) : await api<Item>(`${base}/${id}`, { method: "PUT", json: item });
          list[i] = saved;
          done.add(key);
          setLists((l) => l && { ...l, [col]: l[col].map((x) => (x.id === id ? saved : x)) });
          if (isNew(id)) setSel((s) => (s.type === "item" && s.id === id ? { ...s, id: saved.id! } : s));
        }
        if (dirty.has(`order:${col}`)) {
          await api(`${base}/reorder`, { method: "POST", json: { ids: list.map((x) => x.id) } });
          done.add(`order:${col}`);
        }
      }
      // everything is live now: the draft isn't needed any more
      await api("/api/admin/draft", { method: "DELETE" });
      setDraftState("idle");
      toast("Published — your live site is updated");
    } catch (e) {
      toast(`Publishing stopped: ${(e as Error).message}. What was published is live; the rest stays in your draft.`, "error");
    } finally {
      // whatever didn't publish stays dirty, and the draft effect saves it again
      setDirty((d) => {
        const n = new Set(d);
        done.forEach((k) => n.delete(k));
        return n;
      });
      setSaving(false);
      if (done.size) setReloadKey((k) => k + 1);
    }
  }

  // Ctrl/Cmd+S saves; leaving with unsaved edits asks first.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  // unpublished changes are kept as a draft, so leaving is safe — unless the latest edit is still being saved
  useEffect(() => {
    if (draftState !== "saving") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draftState]);

  /* ---------- preview inputs ---------- */

  const labels = useMemo(() => Object.fromEntries(def.sections.flatMap((s) => s.anchors.map((a) => [a, s.label]))), [def]);
  const themeCss = useMemo(() => (settings ? settingsCss(sanitizeSettings(settings)) : ""), [settings]);

  /* ---------- render ---------- */

  const selectedSection = sel.type === "section" ? sectionById(sel.id) : sel.type === "item" ? def.sections.find((s) => s.collection === sel.collection) : undefined;
  /** The saved document a section's fields edit, and the matching change handler. */
  const valueFor = (source: SectionDef["source"]) => (source === "profile" ? profile : source === "settings" ? settings : story);
  const editorFor = (source: SectionDef["source"]) => (source === "profile" ? editProfile : source === "settings" ? editSettings : editStory) as (v: any) => void;
  const pageValue = def.source === "profile" ? profile : story;
  const editPageValue = def.source === "profile" ? editProfile : editStory;

  const iconBtn = (active: boolean) =>
    `flex h-8 w-8 items-center justify-center rounded-lg transition ${active ? "bg-amber/15 text-amber" : "text-white/50 hover:bg-white/[0.06] hover:text-white"}`;

  return (
    <div className="flex h-screen flex-col bg-[#020d08] text-white">
      {/* ---------- top bar ---------- */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[#04150e] px-3">
        <Link href="/admin" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-white/60 transition hover:bg-white/[0.06] hover:text-white" title="Back to the admin panel">
          <HiOutlineArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Admin</span>
        </Link>
        <button onClick={() => setShowLeft((v) => !v)} className={iconBtn(showLeft)} title="Sections panel" aria-pressed={showLeft}>
          <HiOutlineViewBoards className="h-[18px] w-[18px]" />
        </button>
        <div className="mx-1 h-6 w-px bg-white/10" />
        <CricketBall className="hidden h-6 w-6 shrink-0 md:block" />
        <select
          value={page}
          onChange={(e) => switchPage(e.target.value as PageKey)}
          className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-sm text-white outline-none focus:border-amber/60"
          aria-label="Page"
        >
          {(Object.keys(PAGES) as PageKey[]).map((k) => (
            <option key={k} value={k}>
              {PAGES[k].label} ({PAGES[k].path})
            </option>
          ))}
        </select>

        {/* centre: device, zoom, mode */}
        <div className="mx-auto hidden items-center gap-1 rounded-xl border border-white/[0.07] bg-black/20 p-1 md:flex">
          {(
            [
              ["desktop", HiOutlineDesktopComputer, "Desktop"],
              ["tablet", HiOutlineDeviceTablet, "Tablet"],
              ["mobile", HiOutlineDeviceMobile, "Mobile"],
            ] as const
          ).map(([d, Icon, label]) => (
            <button key={d} onClick={() => setDevice(d)} className={iconBtn(device === d)} title={label} aria-pressed={device === d}>
              <Icon className="h-[18px] w-[18px]" />
            </button>
          ))}
          <div className="mx-1 h-5 w-px bg-white/10" />
          <button
            onClick={() => setZoom(ZOOMS.slice().reverse().find((z) => z < scale - 0.01) ?? ZOOMS[0])}
            className={iconBtn(false)}
            title="Zoom out"
          >
            <HiOutlineZoomOut className="h-[18px] w-[18px]" />
          </button>
          <select
            value={zoom === "fit" ? "fit" : String(zoom)}
            onChange={(e) => setZoom(e.target.value === "fit" ? "fit" : Number(e.target.value))}
            className="w-[92px] rounded-lg bg-transparent px-1 py-1 text-xs text-white/80 outline-none"
            aria-label="Zoom"
          >
            <option value="fit">{zoom === "fit" ? `${Math.round(scale * 100)}% (Fit)` : "Fit"}</option>
            {ZOOMS.map((z) => (
              <option key={z} value={z}>
                {Math.round(z * 100)}%
              </option>
            ))}
          </select>
          <button onClick={() => setZoom(ZOOMS.find((z) => z > scale + 0.01) ?? 1)} className={iconBtn(false)} title="Zoom in">
            <HiOutlineZoomIn className="h-[18px] w-[18px]" />
          </button>
          <div className="mx-1 h-5 w-px bg-white/10" />
          <button onClick={() => setMode("select")} className={iconBtn(mode === "select")} title="Select mode — click a section to edit it" aria-pressed={mode === "select"}>
            <HiOutlineCursorClick className="h-[18px] w-[18px]" />
          </button>
          <button onClick={() => setMode("interact")} className={iconBtn(mode === "interact")} title="Interact mode — use the site like a visitor" aria-pressed={mode === "interact"}>
            <HiOutlineHand className="h-[18px] w-[18px]" />
          </button>
          <button onClick={() => setReloadKey((k) => k + 1)} className={iconBtn(false)} title="Reload preview">
            <HiOutlineRefresh className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <span className="hidden items-center gap-1.5 text-xs text-white/45 xl:flex" aria-live="polite">
            {draftState === "saving" ? (
              <>
                <Spinner /> Saving draft…
              </>
            ) : draftState === "error" ? (
              <span className="text-rose-300">Draft not saved — check your connection</span>
            ) : dirty.size ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-amber" /> Draft saved · not live yet
              </>
            ) : (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Up to date with the live site
              </>
            )}
          </span>
          <a
            href={def.path}
            target="_blank"
            title="Open this preview in a new tab (with your unpublished changes)"
            className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white/80 transition hover:bg-white/10 sm:inline-flex"
          >
            Preview <HiOutlineExternalLink className="h-4 w-4" />
          </a>
          {dirty.size > 0 && (
            <Button variant="ghost" onClick={discard} disabled={saving} className="!py-1.5" title="Throw away all unpublished changes">
              Discard
            </Button>
          )}
          <Button onClick={save} disabled={!ready || saving || dirty.size === 0} className="!py-1.5" title="Put all changes on the live site (Ctrl+S)">
            {saving && <Spinner />}
            {dirty.size ? `Publish · ${dirty.size}` : "Published"}
          </Button>
          <button onClick={() => setShowRight((v) => !v)} className={iconBtn(showRight)} title="Inspector panel" aria-pressed={showRight}>
            <HiOutlineAdjustments className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* ---------- left: section tree ---------- */}
        {showLeft && (
          <aside className="absolute inset-y-0 left-0 z-20 flex w-72 shrink-0 flex-col border-r border-white/[0.07] bg-[#04150e] shadow-2xl lg:static lg:shadow-none">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <p className="cond text-[11px] tracking-[0.14em] text-white/40 uppercase">Sections</p>
              <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-white/50">{def.sections.length}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
              <button
                onClick={selectPage}
                className={`mb-3 flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                  sel.type === "page" ? "border-amber/40 bg-amber/10 text-white" : "border-white/[0.07] text-white/70 hover:bg-white/[0.04]"
                }`}
              >
                <HiOutlineDocumentText className={`h-4 w-4 shrink-0 ${sel.type === "page" ? "text-amber" : "text-white/40"}`} />
                <span className="min-w-0 flex-1 truncate">{def.label}</span>
                <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-white/50">Page</span>
              </button>

              {!ready ? (
                <div className="flex justify-center py-10">
                  <Spinner />
                </div>
              ) : (
                <ol className="space-y-1.5">
                  {def.sections.map((s, i) => {
                    const items = s.collection ? lists![s.collection] : [];
                    const expanded = !!open[s.id];
                    const active = (sel.type === "section" && sel.id === s.id) || (sel.type === "item" && sel.collection === s.collection);
                    const hidden = s.visKey ? !profile!.sections[s.visKey] : page === "story" && !story!.enabled;
                    return (
                      <li key={s.id} className={`rounded-xl border transition ${active ? "border-amber/30 bg-white/[0.03]" : "border-white/[0.06]"}`}>
                        <div className="flex items-center gap-1 py-1 pr-1.5 pl-1">
                          <button
                            onClick={() => setOpen((o) => ({ ...o, [s.id]: !expanded }))}
                            className="flex h-7 w-6 shrink-0 items-center justify-center rounded text-white/40 hover:text-white"
                            aria-label={expanded ? "Collapse" : "Expand"}
                            aria-expanded={expanded}
                          >
                            {expanded ? <HiOutlineChevronDown className="h-3.5 w-3.5" /> : <HiOutlineChevronRight className="h-3.5 w-3.5" />}
                          </button>
                          <button onClick={() => selectSection(s)} className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left">
                            <span className="font-mono text-[10px] text-white/30">{String(i + 1).padStart(2, "0")}</span>
                            <span className={`truncate text-sm font-medium ${hidden ? "text-white/35 line-through" : active ? "text-white" : "text-white/80"}`}>{s.label}</span>
                          </button>
                          {s.collection && <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-white/45">{items.length}</span>}
                          {s.visKey && (
                            <button
                              onClick={() => toggleVisible(s.visKey!)}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/[0.06] hover:text-white"
                              title={hidden ? "Hidden — click to show" : "Visible — click to hide"}
                            >
                              {hidden ? <HiOutlineEyeOff className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                            </button>
                          )}
                        </div>
                        {s.fields && expanded && (
                          <ul className="space-y-0.5 border-t border-white/[0.05] px-2 pt-1.5 pb-2">
                            {s.fields.map((f) => {
                              const value = (valueFor(s.source) as Record<string, unknown> | null)?.[f.name];
                              return (
                                <li key={f.name}>
                                  <button
                                    onClick={() => selectField(s, f.name)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-white/60 transition hover:bg-white/[0.04] hover:text-white"
                                  >
                                    <span className="w-9 shrink-0 rounded bg-white/[0.06] py-0.5 text-center font-mono text-[9px] text-white/45">{FIELD_TAG[f.type] ?? "T"}</span>
                                    <span className="min-w-0 flex-1 truncate">{f.label}</span>
                                    {Array.isArray(value) && <span className="text-[10px] text-white/30">{value.length}</span>}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                        {s.collection && expanded && (
                          <div className="border-t border-white/[0.05] px-2 pt-1.5 pb-2">
                            <div className="mb-1 flex items-center justify-between px-1">
                              <span className="cond text-[10px] tracking-wider text-white/35 uppercase">{COLLECTIONS[s.collection].title}</span>
                              <button onClick={() => addItem(s)} className="flex items-center gap-0.5 text-[11px] text-amber hover:brightness-110">
                                <HiOutlinePlus className="h-3 w-3" /> Add
                              </button>
                            </div>
                            <ul className="space-y-0.5">
                              {items.map((item, k) => {
                                const on = sel.type === "item" && sel.id === item.id;
                                return (
                                  <li key={item.id}>
                                    <button
                                      onClick={() => selectItem(s, item.id!)}
                                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${on ? "bg-amber/15 text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white"}`}
                                    >
                                      <span className="font-mono text-[10px] text-white/25">{String(k + 1).padStart(2, "0")}</span>
                                      <span className="min-w-0 flex-1 truncate">{item[COLLECTIONS[s.collection!].primary] || "Untitled"}</span>
                                      {dirty.has(`item:${s.collection}:${item.id}`) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" title="Unsaved changes" />}
                                    </button>
                                  </li>
                                );
                              })}
                              {items.length === 0 && <li className="px-2 py-1.5 text-xs text-white/35">Nothing yet.</li>}
                            </ul>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            <p className="border-t border-white/[0.06] px-4 py-3 text-[11px] leading-relaxed text-white/35">
              Tip: click any section in the preview to edit it. Edits show in the preview at once; <b className="font-semibold text-white/55">Publish</b> (or <kbd className="rounded bg-white/10 px-1">Ctrl</kbd>+<kbd className="rounded bg-white/10 px-1">S</kbd>) puts them live.
            </p>
          </aside>
        )}

        {/* ---------- centre: live preview ---------- */}
        <main className="min-w-0 flex-1 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.06)_1px,transparent_0)] [background-size:18px_18px]">
          {previewOn ? (
            <Preview
              path={def.path}
              device={device}
              zoom={zoom}
              mode={mode}
              reloadKey={reloadKey}
              refreshKey={refreshKey}
              focus={focus}
              labels={labels}
              themeCss={themeCss}
              onPick={onPick}
              onNavigate={onNavigate}
              onScale={setScale}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Spinner />
            </div>
          )}
        </main>

        {/* ---------- right: inspector ---------- */}
        {showRight && (
          <aside className="absolute inset-y-0 right-0 z-20 flex w-[min(400px,100vw)] shrink-0 flex-col border-l border-white/[0.07] bg-[#04150e] shadow-2xl lg:static lg:shadow-none">
            {!ready ? (
              <div className="flex flex-1 items-center justify-center">
                <Spinner />
              </div>
            ) : (
              <fieldset ref={inspectorRef} disabled={saving} className="flex min-h-0 flex-1 flex-col">
                {sel.type === "page" && (
                  <>
                    <InspectorHead kicker="Selected page" title={def.label} text={`${def.path} — page-wide settings and the look of the whole site.`} />
                    <div className="flex gap-1 border-b border-white/[0.07] px-4 pb-3">
                      {(["content", "style"] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setTab(t)}
                          className={`flex-1 rounded-lg py-1.5 text-sm capitalize transition ${tab === t ? "bg-white/10 text-white" : "text-white/45 hover:text-white"}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto p-4">
                      {tab === "content" ? (
                        <FieldsForm fields={def.pageFields} value={pageValue} onChange={editPageValue} />
                      ) : (
                        <>
                          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 text-xs leading-relaxed text-white/50">
                            <span>Changes show in the preview right away. Press Publish to put them on your live site.</span>
                            <button onClick={() => editSettings({ ...defaultSettings })} className="shrink-0 text-white/60 underline-offset-2 hover:text-amber hover:underline">
                              Reset all
                            </button>
                          </div>
                          <AppearanceForm value={settings!} onChange={editSettings} variant="panel" />
                        </>
                      )}
                    </div>
                  </>
                )}

                {sel.type === "section" && selectedSection && (
                  <>
                    <InspectorHead kicker="Section" title={selectedSection.label} text={selectedSection.description} />
                    <div className="min-h-0 flex-1 overflow-y-auto p-4">
                      {selectedSection.visKey && !profile!.sections[selectedSection.visKey] && (
                        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber/25 bg-amber/10 px-3 py-2.5 text-xs text-amber-100">
                          This section is hidden on the site.
                          <button onClick={() => toggleVisible(selectedSection.visKey!)} className="font-semibold text-amber hover:underline">
                            Show it
                          </button>
                        </div>
                      )}
                      {selectedSection.fields && (
                        <FieldsForm
                          fields={selectedSection.fields}
                          value={valueFor(selectedSection.source)}
                          onChange={editorFor(selectedSection.source)}
                        />
                      )}
                      {selectedSection.collection && (
                        <CollectionList
                          section={selectedSection}
                          items={lists![selectedSection.collection]}
                          dirty={dirty}
                          onSelect={(id) => selectItem(selectedSection, id)}
                          onAdd={() => addItem(selectedSection)}
                        />
                      )}
                    </div>
                  </>
                )}

                {sel.type === "item" &&
                  selectedSection &&
                  (() => {
                    const cfg = COLLECTIONS[sel.collection];
                    const list = lists![sel.collection];
                    const index = list.findIndex((x) => x.id === sel.id);
                    const item = list[index];
                    if (!item) return null;
                    return (
                      <>
                        <InspectorHead kicker={`${selectedSection.label} · ${index + 1} of ${list.length}`} title={item[cfg.primary] || `New ${cfg.singular.toLowerCase()}`} text={cfg.secondary?.(item) || cfg.description} />
                        <div className="flex items-center gap-1 border-b border-white/[0.07] px-4 pb-3">
                          <button onClick={() => selectSection(selectedSection, false)} className="mr-auto text-xs text-white/50 hover:text-white">
                            ← All {cfg.title.toLowerCase()}
                          </button>
                          <button onClick={() => moveItem(sel.collection, item.id!, -1)} disabled={index === 0} className={`${iconBtn(false)} disabled:opacity-30`} title="Move up">
                            <HiOutlineArrowUp className="h-4 w-4" />
                          </button>
                          <button onClick={() => moveItem(sel.collection, item.id!, 1)} disabled={index === list.length - 1} className={`${iconBtn(false)} disabled:opacity-30`} title="Move down">
                            <HiOutlineArrowDown className="h-4 w-4" />
                          </button>
                          <button onClick={() => deleteItem(selectedSection, item)} className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-300/70 transition hover:bg-rose-500/10 hover:text-rose-300" title="Delete">
                            <HiOutlineTrash className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto p-4">
                          <FieldsForm fields={cfg.fields} value={item} onChange={(v) => editItem(sel.collection, v)} />
                        </div>
                      </>
                    );
                  })()}

                <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-white/40">
                  {dirty.size ? (
                    <span>
                      <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber align-middle" />
                      {dirty.size} unpublished change{dirty.size === 1 ? "" : "s"} — in the preview only. Publish to put {dirty.size === 1 ? "it" : "them"} live.
                    </span>
                  ) : (
                    "Everything is published. The preview matches your live site."
                  )}
                </div>
              </fieldset>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function InspectorHead({ kicker, title, text }: { kicker: string; title: string; text?: string }) {
  return (
    <div className="px-4 pt-4 pb-3">
      <p className="cond text-[10px] tracking-[0.14em] text-amber/80 uppercase">{kicker}</p>
      <h2 className="mt-1 truncate font-display text-xl font-bold tracking-wide uppercase">{title}</h2>
      {text && <p className="mt-1 text-xs leading-relaxed text-white/45">{text}</p>}
    </div>
  );
}

function CollectionList({
  section,
  items,
  dirty,
  onSelect,
  onAdd,
}: {
  section: SectionDef;
  items: Item[];
  dirty: Set<string>;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const cfg = COLLECTIONS[section.collection!];
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium text-white/70">{cfg.title}</p>
        <Button onClick={onAdd} className="!px-3 !py-1 text-xs">
          <HiOutlinePlus className="h-3.5 w-3.5" /> Add {cfg.singular.toLowerCase()}
        </Button>
      </div>
      <ul className="space-y-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              onClick={() => onSelect(item.id!)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 text-left transition hover:border-white/20 hover:bg-white/[0.05]"
            >
              {cfg.image && (
                <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white/5">
                  {item[cfg.image] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item[cfg.image]} alt="" className="h-full w-full object-contain" />
                  )}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-white">{item[cfg.primary] || "Untitled"}</span>
                {cfg.secondary && <span className="block truncate text-xs text-white/40">{cfg.secondary(item)}</span>}
              </span>
              {dirty.has(`item:${section.collection}:${item.id}`) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" title="Unsaved changes" />}
              <HiOutlineChevronRight className="h-4 w-4 shrink-0 text-white/30" />
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-white/40">No {cfg.title.toLowerCase()} yet.</li>}
      </ul>
    </div>
  );
}
