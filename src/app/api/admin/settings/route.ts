import { adminRoute, json, refreshSite } from "@/lib/api";
import { getSettings } from "@/lib/content";
import { SettingsModel } from "@/lib/models";
import { sanitizeSettings } from "@/lib/settings";

export const GET = adminRoute(async () => json(await getSettings()));

export const PUT = adminRoute(async (req) => {
  const settings = sanitizeSettings(await req.json().catch(() => ({})));
  await SettingsModel.findOneAndUpdate({}, { $set: settings }, { upsert: true });
  refreshSite();
  return json(await getSettings());
});
