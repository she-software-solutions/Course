import nodemailer, { type Transporter } from "nodemailer";
import { after } from "next/server";
import { db } from "@/lib/db";
import { site } from "@/lib/site";

export type EmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export const emailEnabled = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const fromAddress = process.env.EMAIL_FROM || `She Learn <${process.env.SMTP_USER ?? site.emails[0]}>`;

let transporter: Transporter | null = null;
function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

/**
 * Sends an email and never throws — a failed email must not break the
 * action that triggered it. Without SMTP settings, development prints the
 * email to the terminal; production only logs that nothing was sent
 * (bodies can contain password-reset links).
 */
export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; error?: string }> {
  const to = Array.isArray(msg.to) ? msg.to.join(", ") : msg.to;
  if (!to) return { ok: false, error: "No recipient" };
  if (!emailEnabled) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`\n──── [email: not sent, SMTP not configured] ────\nTo: ${to}\nSubject: ${msg.subject}\n\n${msg.text}\n────────────────────────────────────────────\n`);
    } else {
      console.warn(`[email] SMTP not configured; skipped "${msg.subject}" to ${to}`);
    }
    return { ok: false, error: "SMTP is not configured" };
  }
  try {
    await getTransporter().sendMail({ from: fromAddress, to, subject: msg.subject, html: msg.html, text: msg.text, replyTo: msg.replyTo });
    return { ok: true };
  } catch (err) {
    console.error(`[email] failed to send "${msg.subject}" to ${to}:`, err);
    return { ok: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/** Sends after the response is finished, so pages don't wait on the mail server. */
export function queueEmail(msg: EmailMessage | null | undefined) {
  if (!msg) return;
  after(async () => {
    await sendEmail(msg);
  });
}

/** Addresses that receive admin notifications (contact form, course reviews…). */
export async function adminRecipients() {
  const admins = await db.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { email: true } });
  const extra = process.env.ADMIN_NOTIFY_EMAIL ?? site.emails[0];
  return Array.from(new Set([extra, ...admins.map((a) => a.email)].filter(Boolean)));
}
