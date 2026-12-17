import { connectDB } from "@/lib/db";
import { AdminUserModel, MessageModel, ProfileModel } from "@/lib/models";
import { emailHtml, isMailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { clientIp, error, json, rateLimited } from "@/lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid request");
  // Honeypot field: real visitors never fill it in.
  if (body.company) return json({ ok: true });

  const name = String(body.name ?? "").trim().slice(0, 120);
  const email = String(body.email ?? "").trim().slice(0, 200);
  const subject = String(body.subject ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 5000);
  if (!name || !EMAIL_RE.test(email) || message.length < 5) {
    return error("Please provide your name, a valid email and a message.");
  }
  if (rateLimited(`contact:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
    return error("You have sent several messages already. Please try again later.", 429);
  }
  try {
    await connectDB();
    await MessageModel.create({ name, email, subject, message });
    await notifyOwner({ name, email, subject, message });
    return json({ ok: true });
  } catch (err) {
    console.error("[contact]", err);
    return error("Could not send your message right now. Please email me directly.", 500);
  }
}

/** Emails the new message to the site owner (Reply goes straight to the visitor). Never fails the request. */
async function notifyOwner(m: { name: string; email: string; subject: string; message: string }) {
  if (!isMailConfigured()) return;
  try {
    const profile = await ProfileModel.findOne({}, { email: 1 }).lean<{ email?: string }>();
    const admin = await AdminUserModel.findOne({}, { email: 1 }).lean<{ email?: string }>();
    const to = profile?.email || admin?.email;
    if (!to) return;
    const title = m.subject || "New message from your portfolio";
    await sendMail({
      to,
      replyTo: `${m.name.replace(/[\r\n"<>]/g, " ")} <${m.email}>`,
      subject: `✉️ ${title.replace(/[\r\n]/g, " ")}`,
      text: `${m.name} <${m.email}> wrote:\n\n${m.message}\n\nReply to this email to answer them, or see all messages: ${siteUrl()}/admin/messages`,
      html: emailHtml({
        heading: title,
        paragraphs: [`From: ${m.name} <${m.email}>`, m.message, "Just hit Reply to answer them."],
        button: { label: "Open messages", href: `${siteUrl()}/admin/messages` },
      }),
    });
  } catch (err) {
    console.error("[contact] email notification failed", err); // the message is already saved
  }
}
