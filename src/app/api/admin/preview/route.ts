import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { error, json } from "@/lib/api";

/**
 * Turns on draft mode for this browser, so the public pages show the site builder's unpublished draft.
 * Only a signed-in admin can turn it on.
 */
export async function POST() {
  if (!(await getSession())) return error("Unauthorized", 401);
  (await draftMode()).enable();
  return json({ ok: true });
}

/** Leaves draft mode (anyone may) and goes back to the page, now showing the published site. */
export async function GET(req: Request) {
  (await draftMode()).disable();
  const path = new URL(req.url).searchParams.get("path") || "/";
  // only same-site paths, never "//other.site"
  redirect(path.startsWith("/") && !path.startsWith("//") ? path : "/");
}
