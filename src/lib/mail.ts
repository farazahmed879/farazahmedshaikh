import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Outgoing email over SMTP — works with Gmail (App Password), Zoho, Outlook, Brevo, Resend SMTP, etc.
 * Configure with SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and optionally MAIL_FROM (see .env.example).
 * Shortcut for Gmail: GMAIL_USER + GMAIL_APP_PASSWORD (host defaults to smtp.gmail.com).
 */
function smtpConfig() {
  const env = process.env;
  const user = env.SMTP_USER || env.GMAIL_USER;
  const pass = (env.SMTP_PASS || env.GMAIL_APP_PASSWORD)?.replace(/\s+/g, ""); // app passwords are often pasted with spaces
  const host = env.SMTP_HOST || (env.GMAIL_USER ? "smtp.gmail.com" : undefined);
  return { host, user, pass, port: Number(env.SMTP_PORT || 465) };
}

export function isMailConfigured() {
  const { host, user, pass } = smtpConfig();
  return Boolean(host && user && pass);
}

let transporter: Transporter | undefined;
function getTransporter() {
  if (!transporter) {
    const { host, user, pass, port } = smtpConfig();
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS
      auth: { user, pass },
    });
  }
  return transporter;
}

export type Mail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/** Sends one email. Throws if mail isn't configured or the server rejects it. */
export async function sendMail({ to, subject, text, html, replyTo }: Mail) {
  if (!isMailConfigured()) throw new Error("Email is not configured (set SMTP_HOST, SMTP_USER and SMTP_PASS)");
  const from = process.env.MAIL_FROM || `Portfolio <${smtpConfig().user}>`;
  await getTransporter().sendMail({ from, to, subject, text, html, replyTo });
}

/** The public address links in emails should point to — never taken from the request's Host header. */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A simple branded HTML email (pitch green + amber, like the site). Paragraphs are escaped. */
export function emailHtml({ heading, paragraphs, button }: { heading: string; paragraphs: string[]; button?: { label: string; href: string } }) {
  return `<!doctype html><html><body style="margin:0;background:#03140d;padding:32px 16px;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#f5efdc">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
  <table role="presentation" width="100%" style="max-width:520px;background:#062118;border:1px solid #0f4630;border-radius:16px" cellspacing="0" cellpadding="0">
  <tr><td style="padding:28px 28px 8px"><div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ffb020">Portfolio</div>
  <h1 style="margin:8px 0 0;font-size:22px;color:#f5efdc">${esc(heading)}</h1></td></tr>
  <tr><td style="padding:8px 28px 4px">${paragraphs.map((p) => `<p style="margin:12px 0;font-size:15px;line-height:1.6;color:#d9cfb6;white-space:pre-wrap">${esc(p)}</p>`).join("")}</td></tr>
  ${button ? `<tr><td style="padding:12px 28px 8px"><a href="${esc(button.href)}" style="display:inline-block;background:#ffb020;color:#03140d;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">${esc(button.label)}</a></td></tr>` : ""}
  <tr><td style="padding:16px 28px 26px;font-size:12px;color:#a9bfb2">Sent automatically by your portfolio website.</td></tr>
  </table></td></tr></table></body></html>`;
}
