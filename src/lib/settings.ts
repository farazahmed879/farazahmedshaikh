/**
 * Site-wide look & motion settings, edited in the admin panel under "Appearance & motion".
 * Shared by server and client code (no secrets here).
 */

export type ThemeKey = "night" | "navy" | "maroon" | "charcoal";

export type SiteSettings = {
  /** Background colour family. */
  theme: ThemeKey;
  /** Highlight colour (buttons, ticker, glows) as #rrggbb. */
  accent: string;
  /** Seconds each photo stays on the hero player card. */
  photoSeconds: number;
  /** Seconds per photo in the story page's photo carousels. */
  reelSeconds: number;
  /** Seconds each quote stays on the story page's quote board. */
  quoteSeconds: number;
  /** Seconds for one full loop of the highlights ticker (lower = faster). */
  tickerSeconds: number;
  /** Milliseconds per typed letter in the hero's rotating roles (lower = faster). */
  typingMs: number;
  /** Fade/flip animations as sections scroll into view. */
  scrollAnimations: boolean;
  /** Length of each scroll animation, in milliseconds. */
  scrollMs: number;
  /** The cricket-bat cursor with the ball and click "shot". */
  batCursor: boolean;
  /** Swaying floodlights and drifting glow in the background. */
  backgroundMotion: boolean;
};

export const THEMES: Record<ThemeKey, { label: string; colors: Record<string, string> }> = {
  night: {
    label: "Night match (green)",
    colors: { "pitch-950": "#03140d", "pitch-900": "#062118", "pitch-800": "#0a3324", "pitch-700": "#0f4630", grass: "#1d7a4a", muted: "#a9bfb2" },
  },
  navy: {
    label: "Day-night (navy)",
    colors: { "pitch-950": "#040c1c", "pitch-900": "#08162d", "pitch-800": "#0e2244", "pitch-700": "#16305c", grass: "#2a5bb8", muted: "#a9b6cc" },
  },
  maroon: {
    label: "Test cap (maroon)",
    colors: { "pitch-950": "#150609", "pitch-900": "#220b10", "pitch-800": "#37121a", "pitch-700": "#4e1b26", grass: "#8c2a3c", muted: "#c9aeb3" },
  },
  charcoal: {
    label: "Floodlit (charcoal)",
    colors: { "pitch-950": "#0b0c0e", "pitch-900": "#141619", "pitch-800": "#1e2126", "pitch-700": "#2a2e35", grass: "#3f4a57", muted: "#b0b5bd" },
  },
};

export const ACCENTS = [
  { label: "Amber", value: "#ffb020" },
  { label: "Orange", value: "#ff8a2a" },
  { label: "Red ball", value: "#ff5a64" },
  { label: "Pink", value: "#ff5fa2" },
  { label: "Violet", value: "#a78bfa" },
  { label: "Sky", value: "#38bdf8" },
  { label: "Mint", value: "#8fdcaa" },
];

export const defaultSettings: SiteSettings = {
  theme: "night",
  accent: "#ffb020",
  photoSeconds: 4.5,
  reelSeconds: 4.5,
  quoteSeconds: 6.5,
  tickerSeconds: 38,
  typingMs: 80,
  scrollAnimations: true,
  scrollMs: 800,
  batCursor: true,
  backgroundMotion: true,
};

/** Allowed range for each number, used by the admin sliders and to validate saves. */
export const LIMITS = {
  photoSeconds: { min: 2, max: 15, step: 0.5 },
  reelSeconds: { min: 2, max: 15, step: 0.5 },
  quoteSeconds: { min: 3, max: 20, step: 0.5 },
  tickerSeconds: { min: 10, max: 90, step: 1 },
  typingMs: { min: 30, max: 200, step: 5 },
  scrollMs: { min: 200, max: 2000, step: 50 },
} as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** Fills gaps with defaults and clamps every value into its allowed range. */
export function sanitizeSettings(input: any): SiteSettings {
  const s = input && typeof input === "object" ? input : {};
  const out: SiteSettings = { ...defaultSettings };
  if (s.theme in THEMES) out.theme = s.theme;
  if (typeof s.accent === "string" && HEX.test(s.accent)) out.accent = s.accent.toLowerCase();
  for (const [key, { min, max }] of Object.entries(LIMITS) as [keyof typeof LIMITS, { min: number; max: number }][]) {
    const n = Number(s[key]);
    if (s[key] !== undefined && s[key] !== null && s[key] !== "" && Number.isFinite(n)) out[key] = Math.min(max, Math.max(min, n));
  }
  for (const key of ["scrollAnimations", "batCursor", "backgroundMotion"] as const) {
    if (typeof s[key] === "boolean") out[key] = s[key];
  }
  return out;
}

/** CSS that overrides the theme colours and ticker speed for the public pages. */
export function settingsCss(s: SiteSettings) {
  const vars = Object.entries(THEMES[s.theme].colors).map(([k, v]) => `--color-${k}:${v};`);
  vars.push(`--color-amber:${s.accent};`, `--ticker-seconds:${s.tickerSeconds}s;`);
  return `:root{${vars.join("")}}`;
}
