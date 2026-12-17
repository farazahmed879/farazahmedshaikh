import { resetPassword } from "@/lib/auth";
import { clientIp, error, json, rateLimited } from "@/lib/api";

export async function POST(req: Request) {
  if (rateLimited(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    return error("Too many attempts. Try again in a few minutes.", 429);
  }
  const body = await req.json().catch(() => ({}));
  try {
    const result = await resetPassword(String(body.token ?? ""), String(body.password ?? ""));
    if ("error" in result) return error(result.error, 400);
    return json({ ok: true });
  } catch (err) {
    console.error("[reset]", err);
    return error("Could not reset the password right now (database not reachable).", 500);
  }
}
