import type { Field } from "./fields";
import type { Profile, Story } from "@/lib/types";

/** Profile form groups, shared by the Profile page and the site builder. */
export const PROFILE_GROUPS = {
  hero: {
    title: "Hero",
    description: "The first thing visitors see.",
    fields: [
      { name: "name", label: "Full name", type: "text" },
      { name: "shortName", label: "Navbar brand", type: "text", help: "Shown next to the cricket ball in the navbar." },
      { name: "roles", label: "Rotating roles", type: "tags", help: "Typed out one after another under your name." },
      { name: "tagline", label: "Tagline", type: "textarea", rows: 2 },
      { name: "availabilityText", label: "Availability badge", type: "text", placeholder: "Open to new opportunities" },
      { name: "availableForWork", label: "Available for work (green pulse)", type: "boolean" },
      {
        name: "photos",
        label: "Player card photos",
        type: "images",
        max: 3,
        help: "Up to 3 photos — they fade from one to the next on your player card. The first one is your main photo. Portrait (4:5) photos look best.",
      },
      { name: "cardName", label: "Player card — name", type: "text", placeholder: "First word of your full name", help: "Big name under the photo. Leave empty to use your first name." },
      { name: "cardLabel", label: "Player card — badge", type: "text", placeholder: "Your first rotating role", help: "The dark badge. Leave empty to use your first rotating role." },
      { name: "cardSub", label: "Player card — caption", type: "text", placeholder: "Your location", help: "Small text beside the badge. Leave empty to use your location." },
      { name: "socials", label: "Social links", type: "socials" },
    ],
  },
  about: {
    title: "About",
    description: "Your story and headline numbers.",
    fields: [
      { name: "aboutHeading", label: "Heading", type: "text", full: true },
      { name: "bio", label: "Bio", type: "textarea", rows: 7, help: "Leave a blank line between paragraphs." },
      { name: "location", label: "Location", type: "text" },
      { name: "resumeUrl", label: "Resume", type: "file", help: "Upload a PDF or paste a link (e.g. Google Drive)." },
      { name: "stats", label: "Stats", type: "stats", help: "Numbers animate when they scroll into view." },
    ],
  },
  contact: {
    title: "Contact",
    description: "Shown above the contact form.",
    fields: [
      { name: "contactHeading", label: "Heading", type: "text", full: true },
      { name: "contactMessage", label: "Message", type: "textarea", rows: 3 },
      { name: "email", label: "Public email", type: "email" },
    ],
  },
  sections: {
    title: "Sections & GitHub",
    description: "Turn whole sections on or off.",
    fields: [
      {
        name: "sections",
        label: "Visible sections",
        type: "toggles",
        options: [
          { key: "about", label: "About" },
          { key: "experience", label: "Experience" },
          { key: "projects", label: "Projects" },
          { key: "skills", label: "Skills" },
          { key: "github", label: "GitHub repos" },
          { key: "contact", label: "Contact" },
        ],
      },
      { name: "githubUsername", label: "GitHub username", type: "text" },
      { name: "githubRepoCount", label: "Repos to show", type: "number", help: "Most recently pushed, forks excluded." },
    ],
  },
  seo: {
    title: "SEO",
    description: "How the site appears in search and link previews.",
    fields: [
      { name: "seoTitle", label: "Page title", type: "text", full: true },
      { name: "seoDescription", label: "Meta description", type: "textarea", rows: 2 },
    ],
  },
} satisfies Record<string, { title: string; description: string; fields: Field[] }>;

export type CollectionKey = "experiences" | "projects" | "skills";
export type Item = { id?: string; [key: string]: any };

export type CollectionConfig = {
  title: string;
  singular: string;
  description: string;
  primary: string;
  secondary?: (item: Item) => string;
  image?: string;
  empty: Item;
  fields: Field[];
};

/** The ordered lists (experience, projects, skills), shared by their admin pages and the site builder. */
export const COLLECTIONS: Record<CollectionKey, CollectionConfig> = {
  experiences: {
    title: "Experience",
    singular: "Experience",
    description: "Your work history, shown as an animated timeline.",
    primary: "role",
    secondary: (x) => `${x.company} · ${x.period}`,
    image: "logo",
    empty: { company: "", role: "", period: "", location: "", description: "", highlights: [], tech: [], logo: "" },
    fields: [
      { name: "role", label: "Role / title", type: "text" },
      { name: "company", label: "Company", type: "text" },
      { name: "period", label: "Period", type: "text", placeholder: "Jan 2021 — Present" },
      { name: "location", label: "Location", type: "text" },
      { name: "description", label: "Description", type: "textarea", rows: 4 },
      { name: "highlights", label: "Key achievements", type: "lines", help: "One per line — shown as bullet points." },
      { name: "tech", label: "Tech used", type: "tags" },
      { name: "logo", label: "Company logo", type: "image" },
    ],
  },
  projects: {
    title: "Projects",
    singular: "Project",
    description: "Showcase work. The first featured project is shown as a wide card.",
    primary: "name",
    secondary: (x) => [x.featured ? "★ Featured" : "", x.subtitle].filter(Boolean).join(" · "),
    image: "image",
    empty: { name: "", subtitle: "", description: "", image: "", link: "", repo: "", tags: [], featured: false },
    fields: [
      { name: "name", label: "Project name", type: "text" },
      { name: "subtitle", label: "Short subtitle", type: "text", placeholder: "Cricket scoring web app" },
      { name: "description", label: "Description", type: "textarea", rows: 4 },
      { name: "image", label: "Cover image / logo", type: "image" },
      { name: "link", label: "Live URL", type: "url", placeholder: "https://…" },
      { name: "repo", label: "Source code URL", type: "url", placeholder: "https://github.com/…" },
      { name: "tags", label: "Tech tags", type: "tags", help: "Tags used by 2+ projects become filter buttons." },
      { name: "featured", label: "Featured project", type: "boolean" },
    ],
  },
  skills: {
    title: "Skills",
    singular: "Skill category",
    description: "Each category becomes a tab with animated progress bars.",
    primary: "title",
    secondary: (x) => `${x.skills?.length ?? 0} skills`,
    empty: { title: "", skills: [] },
    fields: [
      { name: "title", label: "Category title", type: "text", full: true },
      { name: "skills", label: "Skills", type: "skills" },
    ],
  },
};

/** Older profiles only have the single `photo`; show it as the first carousel photo. */
export const withPhotos = (p: Profile): Profile => ({ ...p, photos: p.photos?.length ? p.photos : p.photo ? [p.photo] : [] });

/** Tidies the profile before saving: drops empty roles, keeps 3 photos and mirrors the first into `photo`. */
export function cleanProfile(profile: Profile): Profile {
  const photos = (profile.photos ?? []).filter(Boolean).slice(0, 3);
  return { ...profile, roles: profile.roles.filter(Boolean), photos, photo: photos[0] ?? "" };
}

/** Tidies the story before saving: drops list entries that were left completely empty. */
export function cleanStory(story: Story): Story {
  const filled = (v: unknown) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) && v.length > 0);
  const nonEmpty = <T extends object>(list: T[]) => list.filter((x) => Object.values(x).some(filled));
  return {
    ...story,
    spotlights: nonEmpty(story.spotlights ?? []),
    chapters: nonEmpty(story.chapters),
    education: nonEmpty(story.education),
    passions: nonEmpty(story.passions),
    goals: nonEmpty(story.goals),
    gallery: story.gallery.filter((g) => g.image),
    funFacts: story.funFacts.map((f) => f.trim()).filter(Boolean),
  };
}
