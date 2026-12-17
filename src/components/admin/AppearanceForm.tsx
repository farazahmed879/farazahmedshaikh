"use client";

import { Card, inputCls } from "./ui";
import { Toggle } from "./fields";
import { ACCENTS, LIMITS, THEMES, defaultSettings, type SiteSettings, type ThemeKey } from "@/lib/settings";

type NumKey = keyof typeof LIMITS;
export const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Theme, slider-speed and effect controls. Used by the Appearance page (in cards, with a mini preview)
 * and the site builder's Style tab (plain blocks — the live preview is the real site next to it).
 */
export default function AppearanceForm({
  value: s,
  onChange,
  variant = "page",
}: {
  value: SiteSettings;
  onChange: (s: SiteSettings) => void;
  variant?: "page" | "panel";
}) {
  const set = <K extends keyof SiteSettings>(key: K, v: SiteSettings[K]) => onChange({ ...s, [key]: v });
  const Block = variant === "page" ? Card : PanelBlock;

  const slider = (key: NumKey, label: string, unit: string, help: string, hint?: [string, string]) => (
    <Slider label={label} unit={unit} help={help} hint={hint} value={s[key]} limits={LIMITS[key]} fallback={defaultSettings[key]} onChange={(v) => set(key, v)} />
  );

  return (
    <div className={`@container ${variant === "page" ? "space-y-6" : ""}`}>
      <Block>
        <Heading title="Theme" text="The background colour family and the highlight colour used for buttons, the ticker and glows." />
        <p className="mb-2 text-sm font-medium text-white/70">Background</p>
        <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
          {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
            const t = THEMES[key];
            const on = s.theme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => set("theme", key)}
                aria-pressed={on}
                className={`overflow-hidden rounded-xl border text-left transition ${on ? "border-amber ring-2 ring-amber/40" : "border-white/10 hover:border-white/30"}`}
              >
                <div className={`flex ${variant === "page" ? "h-14" : "h-9"}`} style={{ background: t.colors["pitch-900"] }}>
                  {["pitch-950", "pitch-800", "pitch-700", "grass"].map((c) => (
                    <span key={c} className="flex-1" style={{ background: t.colors[c] }} />
                  ))}
                </div>
                <p className="px-3 py-2 text-xs text-white/80 @lg:text-sm">{t.label}</p>
              </button>
            );
          })}
        </div>

        <p className="mt-6 mb-2 text-sm font-medium text-white/70">Highlight colour</p>
        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENTS.map((a) => {
            const on = s.accent.toLowerCase() === a.value;
            return (
              <button
                key={a.value}
                type="button"
                onClick={() => set("accent", a.value)}
                title={a.label}
                aria-label={a.label}
                aria-pressed={on}
                className={`h-8 w-8 rounded-full border-2 transition ${on ? "scale-110 border-white" : "border-transparent hover:scale-105"}`}
                style={{ background: a.value }}
              />
            );
          })}
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs text-white/50">
          Custom
          <input
            type="color"
            value={HEX.test(s.accent) ? s.accent : defaultSettings.accent}
            onChange={(e) => set("accent", e.target.value)}
            className="h-9 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent"
          />
          <input className={`${inputCls} w-28 font-mono`} value={s.accent} maxLength={7} onChange={(e) => set("accent", e.target.value)} aria-label="Highlight colour hex code" />
        </label>

        {variant === "page" && <Preview settings={s} />}
      </Block>

      <Block>
        <Heading title="Sliders & carousels" text="How long each slide stays up before moving on. Visitors can still click the dots, and hovering pauses them." />
        <div className="grid gap-6 @xl:grid-cols-2">
          {slider("photoSeconds", "Player card photos", "s", "Your photos on the hero player card (home page).")}
          {slider("reelSeconds", "Story photo carousels", "s", "Photo carousels in the story page's main events.")}
          {slider("quoteSeconds", "Quote board", "s", "“Words I live by” quotes on the story page.")}
        </div>
      </Block>

      <Block>
        <Heading title="Text & ticker" text="Speed of the moving text on the home page." />
        <div className="grid gap-6 @xl:grid-cols-2">
          {slider("tickerSeconds", "Highlights ticker", "s per loop", "Time for one full scroll of the ticker band. Lower is faster.", ["Faster", "Slower"])}
          {slider("typingMs", "Typing speed (rotating roles)", "ms per letter", "How quickly your roles are typed under your name. Lower is faster.", ["Faster", "Slower"])}
        </div>
      </Block>

      <Block>
        <Heading title="Effects" text="Turn the extra motion on or off. Visitors who ask their device for reduced motion never see these anyway." />
        <div className="grid gap-3 @xl:grid-cols-2">
          <Toggle label="Scroll animations (sections fade and flip in)" checked={s.scrollAnimations} onChange={(v) => set("scrollAnimations", v)} />
          <Toggle label="Cricket bat cursor & click shot" checked={s.batCursor} onChange={(v) => set("batCursor", v)} />
          <Toggle label="Moving floodlights in the background" checked={s.backgroundMotion} onChange={(v) => set("backgroundMotion", v)} />
        </div>
        <div className={`mt-6 grid gap-6 @xl:grid-cols-2 ${s.scrollAnimations ? "" : "pointer-events-none opacity-40"}`}>
          {slider("scrollMs", "Scroll animation length", "ms", "How long each section takes to animate in.", ["Snappy", "Gentle"])}
        </div>
      </Block>
    </div>
  );
}

function PanelBlock({ children }: { children: React.ReactNode }) {
  return <div className="border-b border-white/[0.06] py-5 first:pt-0 last:border-0">{children}</div>;
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="text-sm text-white/45">{text}</p>
    </div>
  );
}

function Slider({
  label,
  unit,
  help,
  hint,
  value,
  fallback,
  limits,
  onChange,
}: {
  label: string;
  unit: string;
  help: string;
  hint?: [string, string];
  value: number;
  fallback: number;
  limits: { min: number; max: number; step: number };
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label className="text-sm font-medium text-white/70">{label}</label>
        <span className="shrink-0 font-mono text-sm text-amber">
          {value}
          <span className="ml-1 text-xs text-white/40">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={limits.min}
        max={limits.max}
        step={limits.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-amber"
        aria-label={label}
      />
      <div className="mt-1 flex justify-between text-[11px] text-white/30">
        <span>{hint?.[0] ?? `${limits.min}`}</span>
        {value !== fallback && (
          <button type="button" onClick={() => onChange(fallback)} className="text-white/40 underline-offset-2 hover:text-amber hover:underline">
            default {fallback}
          </button>
        )}
        <span>{hint?.[1] ?? `${limits.max}`}</span>
      </div>
      <p className="mt-1.5 text-xs text-white/40">{help}</p>
    </div>
  );
}

/** A small mock of the site in the chosen colours, so changes can be judged before saving. */
function Preview({ settings }: { settings: SiteSettings }) {
  const c = THEMES[settings.theme].colors;
  const accent = HEX.test(settings.accent) ? settings.accent : defaultSettings.accent;
  return (
    <div className="mt-6">
      <p className="mb-2 text-sm font-medium text-white/70">Preview</p>
      <div className="overflow-hidden rounded-xl border border-white/10" style={{ background: c["pitch-900"] }}>
        <div className="flex items-center justify-between px-4 py-3" style={{ background: c["pitch-950"] }}>
          <span className="font-display font-bold tracking-wide text-[#f5efdc] uppercase">Your name</span>
          <span className="h-[3px] w-16 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
        </div>
        <div className="space-y-3 px-4 py-5">
          <p className="font-display text-2xl font-black text-[#f5efdc] uppercase">
            Developer <span style={{ color: accent }}>&amp; more</span>
          </p>
          <p className="text-sm" style={{ color: c.muted }}>
            Body text and descriptions use this softer tone.
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: accent, color: c["pitch-950"] }}>
              Main button
            </span>
            <span className="rounded-full border-2 px-4 py-2 text-sm text-[#f5efdc]" style={{ borderColor: c["pitch-700"], background: c["pitch-800"] }}>
              Card
            </span>
          </div>
        </div>
        <div className="cond border-y-2 px-4 py-2 text-sm" style={{ background: accent, color: c["pitch-950"], borderColor: c["pitch-950"] }}>
          Highlights ticker · Project one · Project two
        </div>
      </div>
    </div>
  );
}
