import { adminRoute, error, json } from "@/lib/api";
import { getSession, recoveryEmail } from "@/lib/auth";
import { AdminUserModel } from "@/lib/models";
import { emailHtml, isMailConfigured, sendMail } from "@/lib/mail";

/** Sends a test email to the admin's recovery address, to check the SMTP settings. */
export const POST = adminRoute(async () => {
  if (!isMailConfigured()) return error("Email isn't configured yet — add the SMTP settings first.", 400);
  const session = await getSession();
  const user = await AdminUserModel.findById(session!.id).lean<{ email?: string }>();
  const to = await recoveryEmail(user ?? {});
  if (!to) return error("Set a recovery email first.", 400);
  try {
    await sendMail({
      to,
      subject: "Test email from your portfolio",
      text: "Email is working. Password-reset links and contact-form messages will arrive here.",
      html: emailHtml({ heading: "Email is working ✓", paragraphs: ["Password-reset links and contact-form messages will arrive at this address."] }),
    });
  } catch (err) {
    return error(`The mail server refused: ${(err as Error).message}`, 502);
  }
  return json({ ok: true, to });
});
