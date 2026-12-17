import { requestPasswordReset } from "@/lib/auth";
import { clientIp, error, json, rateLimited } from "@/lib/api";

// Always the same answer, so this can't be used to find out which usernames or emails exist.
const SENT = { ok: true, message: "If that matches the admin account, a reset link is on its way. Check your inbox (and spam)." };

export async function POST(req: Request) {
  if (rateLimited(`forgot:${clientIp(req)}`, 5, 15 * 60 * 1000)) {
    return error("Too many requests. Try again in a few minutes.", 429);
  }
  const body = await req.json().catch(() => ({}));
  const identifier = String(body.identifier ?? "").slice(0, 200);
  try {
    await requestPasswordReset(identifier);
  } catch (err) {
    console.error("[forgot]", err); // e.g. the mail server refused — still answer the same way
  }
  return json(SENT);
}
