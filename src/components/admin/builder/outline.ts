import type { Field } from "../fields";
import { PROFILE_GROUPS, type CollectionKey } from "../editorConfig";
import { STORY_SECTIONS } from "../storySections";
import type { Sections } from "@/lib/types";
import { LIMITS } from "@/lib/settings";

export type PageKey = "home" | "story";

/** One row in the builder's section tree, tied to a `<section id>` on the live page. */
export type SectionDef = {
  id: string;
  label: string;
  description: string;
  /** Section ids on the public page; the first one that exists is scrolled to and outlined. */
  anchors: string[];
  /** Which saved document the fields edit. */
  source: "profile" | "story" | "settings" | "collection";
  fields?: Field[];
  collection?: CollectionKey;
  /** Home-page sections that can be hidden from the "Visible sections" toggles. */
  visKey?: keyof Sections;
};

export type PageDef = {
  label: string;
  path: string;
  /** Fields edited on the page node itself (Content tab). */
  source: "profile" | "story";
  pageFields: Field[];
  sections: SectionDef[];
};

const pick = (fields: Field[], ...names: string[]) => fields.filter((f) => names.includes(f.name));
const omit = (fields: Field[], ...names: string[]) => fields.filter((f) => !names.includes(f.name));

export const PAGES: Record<PageKey, PageDef> = {
  home: {
    label: "Home — Portfolio",
    path: "/",
    source: "profile",
    pageFields: [...PROFILE_GROUPS.seo.fields, ...pick(PROFILE_GROUPS.sections.fields, "sections")],
    sections: [
      { id: "hero", label: "Hero", description: PROFILE_GROUPS.hero.description, anchors: ["home"], source: "profile", fields: PROFILE_GROUPS.hero.fields },
      {
        id: "ticker",
        label: "Highlights ticker",
        description: "The scrolling band under the hero. It lists your current job and your projects automatically.",
        anchors: ["highlights"],
        source: "settings",
        fields: [
          {
            name: "tickerSeconds",
            label: "Scroll speed",
            type: "range",
            ...LIMITS.tickerSeconds,
            unit: "s",
            hint: ["Faster", "Slower"],
            help: "Seconds for one full loop of the band — lower is faster. The preview updates as you drag; press Save to publish it.",
          },
        ],
      },
      { id: "about", label: "About", description: PROFILE_GROUPS.about.description, anchors: ["about"], source: "profile", fields: PROFILE_GROUPS.about.fields, visKey: "about" },
      { id: "experience", label: "Experience", description: "Your work history timeline.", anchors: ["experience"], source: "collection", collection: "experiences", visKey: "experience" },
      { id: "projects", label: "Projects", description: "Project cards. The first featured project is shown wide.", anchors: ["projects"], source: "collection", collection: "projects", visKey: "projects" },
      { id: "skills", label: "Skills", description: "Each category becomes a tab.", anchors: ["skills"], source: "collection", collection: "skills", visKey: "skills" },
      {
        id: "github",
        label: "GitHub repos",
        description: "Your latest public repositories, loaded from GitHub.",
        anchors: ["github"],
        source: "profile",
        fields: pick(PROFILE_GROUPS.sections.fields, "githubUsername", "githubRepoCount"),
        visKey: "github",
      },
      { id: "contact", label: "Contact", description: PROFILE_GROUPS.contact.description, anchors: ["contact"], source: "profile", fields: PROFILE_GROUPS.contact.fields, visKey: "contact" },
    ],
  },
  story: {
    label: "My story",
    path: "/career",
    source: "story",
    pageFields: pick(STORY_SECTIONS[0].fields, "enabled", "navLabel"),
    sections: STORY_SECTIONS.map((s) => ({
      id: `story-${s.slug}`,
      label: s.label.replace(" & settings", ""),
      description: s.description,
      // the goals section is called "future", or "dream" when there are no goals yet
      anchors: s.slug === "goals" ? ["future", "dream"] : s.slug === "intro" ? ["intro"] : [s.anchor],
      source: "story" as const,
      // "show this page" and the menu label live on the page node
      fields: s.slug === "intro" ? omit(s.fields, "enabled", "navLabel") : s.fields,
    })),
  },
};

/** Which page a public URL belongs to, if any. */
export const pageForPath = (path: string): PageKey | null =>
  path === "/" ? "home" : path.replace(/\/+$/, "") === "/career" ? "story" : null;
