import { adminRoute, error, json } from "@/lib/api";
import { readDraft } from "@/lib/content";
import { DraftModel } from "@/lib/models";

const MAX_BYTES = 8 * 1024 * 1024;

/** The site builder's unpublished changes (null when there are none). */
export const GET = adminRoute(async () => json(await readDraft()));

/** Saves the builder's current state as the draft that draft-mode previews show. */
export const PUT = adminRoute(async (req) => {
  const text = await req.text();
  if (text.length > MAX_BYTES) return error("Draft is too large", 413);
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return error("Invalid draft", 400);
  }
  if (!data || typeof data !== "object" || !data.profile || !data.story || !data.settings || !data.lists || !Array.isArray(data.dirty)) {
    return error("Invalid draft", 400);
  }
  await DraftModel.findOneAndUpdate({}, { $set: { data } }, { upsert: true });
  return json({ ok: true });
});

/** Throws the draft away (after publishing, or when the changes are discarded). */
export const DELETE = adminRoute(async () => {
  await DraftModel.deleteMany({});
  return json({ ok: true });
});
