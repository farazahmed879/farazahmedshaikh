import { getSession, recoveryEmail, updateCredentials } from "@/lib/auth";
import { clientIp, error, json, rateLimited } from "@/lib/api";
import { AdminUserModel } from "@/lib/models";
import { isMailConfigured } from "@/lib/mail";

export async function GET() {
  const session = await getSession();
  if (!session) return error("Unauthorized", 401);
  const user = await AdminUserModel.findById(session.id).lean<{ email?: string }>();
  return json({
    username: session.username,
    isDefault: session.isDefault,
    email: user?.email ?? "",
    // where reset links actually go right now (recovery email, or the public profile email)
    resetTo: await recoveryEmail(user ?? {}),
    mailConfigured: isMailConfigured(),
  });
}

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return error("Unauthorized", 401);
  if (rateLimited(`account:${clientIp(req)}`, 10, 15 * 60 * 1000)) {
    return error("Too many attempts. Try again in a few minutes.", 429);
  }
  const body = await req.json().catch(() => ({}));
  const result = await updateCredentials(session.id, {
    currentPassword: String(body.currentPassword ?? ""),
    username: body.username !== undefined ? String(body.username) : undefined,
    newPassword: body.newPassword ? String(body.newPassword) : undefined,
    email: body.email !== undefined ? String(body.email) : undefined,
  });
  if ("error" in result) return error(result.error, 400);
  return json({ ok: true });
}
