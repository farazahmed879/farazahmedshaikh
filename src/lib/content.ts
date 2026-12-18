import "server-only";
import { cache } from "react";
import { draftMode } from "next/headers";
import { connectDB, isDbConfigured } from "./db";
import { DraftModel, ExperienceModel, ProfileModel, ProjectModel, SettingsModel, SkillCategoryModel, StoryModel, serialize } from "./models";
import { defaultSettings, sanitizeSettings, type SiteSettings } from "./settings";
import { defaultContent, defaultExperiences, defaultProfile, defaultProjects, defaultSkills, defaultStory } from "./defaults";
import type { Experience, Profile, Project, SiteContent, SkillCategory, Story } from "./types";

let seeding: Promise<void> | null = null;

/** Fills empty collections with the default content (runs once per empty DB). */
export async function ensureSeeded() {
  if (!seeding) {
    seeding = (async () => {
      await connectDB();
      const [p, e, pr, s] = await Promise.all([
        ProfileModel.estimatedDocumentCount(),
        ExperienceModel.estimatedDocumentCount(),
        ProjectModel.estimatedDocumentCount(),
        SkillCategoryModel.estimatedDocumentCount(),
      ]);
      if (p === 0) await ProfileModel.create(defaultProfile);
      // Only seed lists on a brand-new database (no profile yet), so deleting
      // every item from the admin panel doesn't bring the defaults back.
      if (p === 0 && e === 0) await ExperienceModel.insertMany(defaultExperiences);
      if (p === 0 && pr === 0) await ProjectModel.insertMany(defaultProjects);
      if (p === 0 && s === 0) await SkillCategoryModel.insertMany(defaultSkills);
    })().catch((err) => {
      seeding = null;
      throw err;
    });
  }
  return seeding;
}

export async function getProfile(): Promise<Profile> {
  await ensureSeeded();
  const doc = await ProfileModel.findOne().lean();
  return { ...defaultProfile, ...serialize<Profile>(doc) };
}

/** The /career page content; created from the draft defaults the first time. */
export async function getStory(): Promise<Story> {
  if (!isDbConfigured()) return defaultStory;
  try {
    await connectDB();
    let doc = await StoryModel.findOne().lean();
    if (!doc) {
      await StoryModel.updateOne({}, { $setOnInsert: defaultStory }, { upsert: true });
      doc = await StoryModel.findOne().lean();
    }
    return { ...defaultStory, ...serialize<Story>(doc) };
  } catch (err) {
    console.error("[content] Falling back to default story:", (err as Error).message);
    return defaultStory;
  }
}

/** Look & motion settings for the public pages (defaults until saved in the admin panel). */
export async function getSettings(): Promise<SiteSettings> {
  if (!isDbConfigured()) return defaultSettings;
  try {
    await connectDB();
    return sanitizeSettings(await SettingsModel.findOne().lean());
  } catch (err) {
    console.error("[content] Falling back to default settings:", (err as Error).message);
    return defaultSettings;
  }
}

export async function getSiteContent(): Promise<SiteContent> {
  if (!isDbConfigured()) return defaultContent;
  try {
    await ensureSeeded();
    const [profile, experiences, projects, skills] = await Promise.all([
      getProfile(),
      ExperienceModel.find().sort({ order: 1, createdAt: 1 }).lean(),
      ProjectModel.find().sort({ order: 1, createdAt: 1 }).lean(),
      SkillCategoryModel.find().sort({ order: 1, createdAt: 1 }).lean(),
    ]);
    return {
      profile,
      experiences: serialize<Experience[]>(experiences),
      projects: serialize<Project[]>(projects),
      skills: serialize<SkillCategory[]>(skills),
    };
  } catch (err) {
    console.error("[content] Falling back to default content:", (err as Error).message);
    return defaultContent;
  }
}

/* ---------- draft preview (site builder) ---------- */

/** What the site builder keeps as a draft until it's published. */
export type Draft = {
  profile: Profile;
  story: Story;
  settings: SiteSettings;
  lists: { experiences: Experience[]; projects: Project[]; skills: SkillCategory[] };
  /** Which parts changed (e.g. "profile", "item:projects:<id>"), so publishing writes only those. */
  dirty: string[];
};

/** The saved draft, if any. Admin API routes use this; public pages go through `getPageContent`. */
export async function readDraft(): Promise<Draft | null> {
  if (!isDbConfigured()) return null;
  await connectDB();
  const doc = await DraftModel.findOne().lean<{ data?: Draft }>();
  return doc?.data ?? null;
}

/**
 * Everything a public page shows. In draft mode — which only a signed-in admin can switch on, from the
 * site builder — the builder's unpublished draft is shown instead of the published content.
 * Wrapped in `cache` so the layout's metadata and the page share one lookup per request.
 */
export const getPageContent = cache(async () => {
  let previewing = false;
  try {
    previewing = (await draftMode()).isEnabled;
  } catch {
    // outside a request (e.g. at build time): never a preview
  }
  const [content, story, settings, draft] = await Promise.all([
    getSiteContent(),
    getStory(),
    getSettings(),
    previewing ? readDraft().catch(() => null) : null,
  ]);
  if (!draft) return { ...content, story, settings, previewing, hasDraft: false };
  return {
    profile: { ...content.profile, ...draft.profile },
    experiences: draft.lists?.experiences ?? content.experiences,
    projects: draft.lists?.projects ?? content.projects,
    skills: draft.lists?.skills ?? content.skills,
    story: { ...story, ...draft.story },
    settings: sanitizeSettings(draft.settings),
    previewing,
    hasDraft: true,
  };
});
