import { site } from "@/lib/site";
import { formatDate, formatDateTime, formatINR } from "@/lib/utils";
import type { EmailMessage } from "@/lib/email/mailer";

type Recipient = { name: string; email: string };
type Detail = [label: string, value: string];
type Content = {
  preheader: string;
  heading: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  details?: Detail[];
  quote?: string;
  footnote?: string;
};

const PINK = "#d63384";
const INK = "#1e1233";
const MUTED = "#5f5668";

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();
const firstName = (name: string) => name.split(/\s+/)[0] || name;

/** Branded, inline-styled HTML (email clients ignore <style>) plus a plain-text version. */
function render(to: Recipient | string | string[], subject: string, c: Content): EmailMessage {
  const p = (t: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${INK}">${escapeHtml(t)}</p>`;
  const details = c.details?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:4px 0 18px;border:1px solid #ede4ea;border-radius:10px;border-collapse:separate">${c.details
        .map(
          ([k, v]) =>
            `<tr><td style="padding:9px 14px;font-size:13px;color:${MUTED};width:38%;border-bottom:1px solid #f4eef2">${escapeHtml(k)}</td><td style="padding:9px 14px;font-size:14px;color:${INK};font-weight:600;border-bottom:1px solid #f4eef2">${escapeHtml(v)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const quote = c.quote
    ? `<div style="margin:0 0 18px;padding:12px 16px;border-left:3px solid ${PINK};background:#fdf2f8;border-radius:6px;font-size:14px;line-height:1.6;color:${INK};white-space:pre-line">${escapeHtml(c.quote)}</div>`
    : "";
  const button = c.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 20px"><tr><td style="border-radius:8px;background:${PINK}"><a href="${escapeHtml(c.button.url)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px">${escapeHtml(c.button.label)}</a></td></tr></table>
       <p style="margin:0 0 14px;font-size:12px;color:${MUTED}">Button not working? Copy this link: <a href="${escapeHtml(c.button.url)}" style="color:${PINK};word-break:break-all">${escapeHtml(c.button.url)}</a></p>`
    : "";

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#faf5f8;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(c.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #ede4ea">
<tr><td style="padding:22px 28px;border-bottom:3px solid #ff69b4"><img src="${absoluteUrl("/brand/logo-light.png")}" width="140" alt="${escapeHtml(site.name)}" style="display:block;height:auto;border:0"></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${INK}">${escapeHtml(c.heading)}</h1>
${c.paragraphs.map(p).join("")}${details}${quote}${button}
${c.footnote ? `<p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:${MUTED}">${escapeHtml(c.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 28px;background:${INK};color:#cfc3d8;font-size:12px;line-height:1.6">
<strong style="color:#ffffff">${escapeHtml(site.name)}</strong> · ${escapeHtml(site.tagline)}<br>
${escapeHtml(site.emails[0])} · ${escapeHtml(site.phones[0])} · ${escapeHtml(site.locations.join(" · "))}
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    c.heading,
    "",
    ...c.paragraphs.flatMap((t) => [t, ""]),
    ...(c.details ?? []).map(([k, v]) => `${k}: ${v}`),
    c.details?.length ? "" : null,
    c.quote ? `"${c.quote}"\n` : null,
    c.button ? `${c.button.label}: ${c.button.url}\n` : null,
    c.footnote ?? null,
    "",
    `— ${site.name}`,
    `${site.emails[0]} · ${site.phones[0]}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const toAddr = typeof to === "string" || Array.isArray(to) ? to : to.email;
  return { to: toAddr, subject, html, text };
}

// ---------- account ----------

export const welcomeEmail = (u: Recipient) =>
  render(u, "Welcome to She Learn", {
    preheader: "Your account is ready. Start learning today.",
    heading: `Welcome, ${firstName(u.name)}!`,
    paragraphs: [
      "Your She Learn account is ready. Explore industry-ready video courses, ask your tutors questions, and earn verified certificates.",
      "Enrollments give you 1 year of access to a course.",
    ],
    button: { label: "Browse courses", url: absoluteUrl("/courses") },
  });

export const passwordResetEmail = (u: Recipient, url: string, minutes: number) =>
  render(u, "Reset your She Learn password", {
    preheader: `This link expires in ${minutes} minutes.`,
    heading: "Reset your password",
    paragraphs: [`Hi ${firstName(u.name)}, we received a request to reset the password for your She Learn account.`, `The link below works once and expires in ${minutes} minutes.`],
    button: { label: "Choose a new password", url },
    footnote: "If you didn't ask for this, you can ignore this email — your password stays the same.",
  });

export const passwordChangedEmail = (u: Recipient) =>
  render(u, "Your She Learn password was changed", {
    preheader: "If this wasn't you, contact us right away.",
    heading: "Your password was changed",
    paragraphs: [
      `Hi ${firstName(u.name)}, the password for your She Learn account was just changed. You've been signed out on your other devices.`,
      `If you didn't do this, reset your password now and contact us at ${site.emails[0]}.`,
    ],
    button: { label: "Reset password", url: absoluteUrl("/forgot-password") },
  });

export const roleChangedEmail = (u: Recipient, role: "TUTOR" | "ADMIN") =>
  render(u, role === "TUTOR" ? "You're now a She Learn tutor" : "You're now a She Learn admin", {
    preheader: role === "TUTOR" ? "Start building your first course." : "You now have access to the admin console.",
    heading: role === "TUTOR" ? "Welcome to the Tutor studio" : "Admin access granted",
    paragraphs:
      role === "TUTOR"
        ? [`Hi ${firstName(u.name)}, your account has been upgraded to Tutor.`, "In the Tutor studio you can build courses from YouTube or Vimeo videos, add quizzes and assignments, and submit them for review."]
        : [`Hi ${firstName(u.name)}, your account now has admin access to She Learn.`],
    button: role === "TUTOR" ? { label: "Open Tutor studio", url: absoluteUrl("/tutor") } : { label: "Open admin console", url: absoluteUrl("/admin") },
    footnote: "You may need to log out and back in to see the new menu.",
  });

// ---------- learning ----------

export const enrollmentEmail = (u: Recipient, course: { title: string; slug: string }, expiresAt: Date | null, payment?: { amount: number; paymentId: string | null; renewal: boolean }) =>
  render(u, payment?.renewal ? `Access renewed: ${course.title}` : `You're enrolled: ${course.title}`, {
    preheader: expiresAt ? `Access valid until ${formatDate(expiresAt)}.` : "Start your first lesson now.",
    heading: payment?.renewal ? "Your access has been renewed" : "You're enrolled!",
    paragraphs: [`Hi ${firstName(u.name)}, you now have access to ${course.title}.`],
    details: [
      ["Course", course.title],
      ...(expiresAt ? ([["Access valid until", formatDate(expiresAt)]] as Detail[]) : []),
      ...(payment ? ([["Amount paid", formatINR(payment.amount)], ["Payment ID", payment.paymentId ?? "—"]] as Detail[]) : []),
    ],
    button: { label: "Start learning", url: absoluteUrl(`/learn/${course.slug}`) },
    footnote: payment ? "Enrollments are non-refundable, as per our refund policy. Keep this email as your payment receipt." : undefined,
  });

export const certificateEmail = (u: Recipient, course: { title: string }, code: string) =>
  render(u, `Your certificate for ${course.title}`, {
    preheader: "Congratulations on completing your course!",
    heading: "Congratulations! 🎉",
    paragraphs: [`Hi ${firstName(u.name)}, you've completed ${course.title} and earned your certificate of completion.`, "Download it as a PDF or add it to your LinkedIn profile."],
    details: [["Certificate ID", code]],
    button: { label: "View certificate", url: absoluteUrl(`/certificates/${code}`) },
  });

export const assignmentGradedEmail = (
  u: Recipient,
  a: { title: string; courseTitle: string; courseSlug: string; assignmentId: string; status: "GRADED" | "RESUBMIT"; score: number; maxScore: number; feedback: string | null },
) =>
  render(u, a.status === "GRADED" ? `Assignment graded: ${a.title}` : `Please resubmit: ${a.title}`, {
    preheader: a.status === "GRADED" ? `You scored ${a.score}/${a.maxScore}.` : "Your mentor asked for changes.",
    heading: a.status === "GRADED" ? "Your assignment has been graded" : "Your mentor asked you to resubmit",
    paragraphs: [`Hi ${firstName(u.name)}, your mentor reviewed "${a.title}" in ${a.courseTitle}.`],
    details: [["Score", `${a.score} / ${a.maxScore}`]],
    quote: a.feedback ?? undefined,
    button: { label: a.status === "GRADED" ? "View feedback" : "Resubmit assignment", url: absoluteUrl(`/learn/${a.courseSlug}?assignment=${a.assignmentId}`) },
  });

export const questionAnsweredEmail = (u: Recipient, q: { title: string; answerer: string; isTutor: boolean; answer: string; url: string }) =>
  render(u, `New answer: ${q.title}`, {
    preheader: `${q.answerer} replied to your question.`,
    heading: q.isTutor ? "Your tutor answered your question" : "New reply to your question",
    paragraphs: [`Hi ${firstName(u.name)}, ${q.answerer} replied to "${q.title}".`],
    quote: q.answer.length > 600 ? q.answer.slice(0, 600) + "…" : q.answer,
    button: { label: "View the discussion", url: q.url },
  });

export const newQuestionEmail = (tutor: Recipient, q: { learner: string; title: string; body: string; courseTitle: string; lessonTitle: string }) =>
  render(tutor, `New question in ${q.courseTitle}`, {
    preheader: `${q.learner}: ${q.title}`,
    heading: "A learner asked a question",
    paragraphs: [`${q.learner} asked a question on "${q.lessonTitle}" in ${q.courseTitle}.`],
    details: [["Question", q.title]],
    quote: q.body.length > 600 ? q.body.slice(0, 600) + "…" : q.body,
    button: { label: "Answer in Q&A inbox", url: absoluteUrl("/tutor/questions") },
  });

export const expiryReminderEmail = (u: Recipient, course: { title: string; slug: string }, expiresAt: Date) =>
  render(u, `Your access to ${course.title} ends soon`, {
    preheader: `Access ends on ${formatDate(expiresAt)}.`,
    heading: "Your course access ends soon",
    paragraphs: [
      `Hi ${firstName(u.name)}, your 1-year access to ${course.title} ends on ${formatDate(expiresAt)}.`,
      "Finish your remaining lessons before then. After that, you can renew to continue — your progress is saved.",
    ],
    button: { label: "Continue learning", url: absoluteUrl(`/learn/${course.slug}`) },
  });

// ---------- tutors & admins ----------

export const courseSubmittedEmail = (admins: string[], c: { title: string; tutor: string }) =>
  render(admins, `Course awaiting review: ${c.title}`, {
    preheader: `${c.tutor} submitted a course for review.`,
    heading: "A course is waiting for review",
    paragraphs: [`${c.tutor} submitted "${c.title}" for review.`],
    button: { label: "Open review queue", url: absoluteUrl("/admin/courses?status=PENDING_REVIEW") },
  });

export const courseReviewedEmail = (tutor: Recipient, c: { id: string; title: string; slug: string; approved: boolean; note?: string }) =>
  render(tutor, c.approved ? `Published: ${c.title}` : `Changes requested: ${c.title}`, {
    preheader: c.approved ? "Your course is now live." : "An admin left feedback on your course.",
    heading: c.approved ? "Your course is live 🎉" : "Changes requested on your course",
    paragraphs: c.approved
      ? [`Hi ${firstName(tutor.name)}, "${c.title}" has been approved and is now visible in the course catalog.`]
      : [`Hi ${firstName(tutor.name)}, an admin reviewed "${c.title}" and asked for some changes before it can be published.`],
    quote: c.approved ? undefined : c.note,
    button: c.approved ? { label: "View course page", url: absoluteUrl(`/courses/${c.slug}`) } : { label: "Edit course", url: absoluteUrl(`/tutor/courses/${c.id}`) },
  });

// ---------- internships, events, contact ----------

export const internshipAppliedEmail = (u: Recipient, title: string) =>
  render(u, `Application received: ${title}`, {
    preheader: "We'll review your application and get back to you.",
    heading: "We've received your application",
    paragraphs: [`Hi ${firstName(u.name)}, thanks for applying for the ${title} internship at ${site.name}.`, "Our team reviews every application and will update you by email."],
    button: { label: "Track your application", url: absoluteUrl("/dashboard/activity") },
  });

export const internshipAdminEmail = (admins: string[], a: { applicant: string; email: string; title: string; internshipId: string }) =>
  render(admins, `New internship application: ${a.title}`, {
    preheader: `${a.applicant} applied.`,
    heading: "New internship application",
    paragraphs: [`${a.applicant} (${a.email}) applied for ${a.title}.`],
    button: { label: "Review applications", url: absoluteUrl(`/admin/internships/${a.internshipId}`) },
  });

const statusCopy: Record<string, { subject: string; heading: string; body: string }> = {
  SHORTLISTED: { subject: "You've been shortlisted", heading: "Good news — you're shortlisted!", body: "Our team will contact you soon with the next steps." },
  ACCEPTED: { subject: "Your internship application was accepted", heading: "Congratulations — you're in! 🎉", body: "Our team will contact you with your start date and onboarding details." },
  REJECTED: { subject: "Update on your internship application", heading: "Update on your application", body: "Thank you for your interest. We aren't able to offer you a place this time, but we encourage you to apply again for future batches." },
};

export const applicationStatusEmail = (u: Recipient, title: string, status: string) => {
  const c = statusCopy[status];
  if (!c) return null;
  return render(u, `${c.subject}: ${title}`, {
    preheader: c.heading,
    heading: c.heading,
    paragraphs: [`Hi ${firstName(u.name)}, this is an update on your application for the ${title} internship.`, c.body],
    button: { label: "View your applications", url: absoluteUrl("/dashboard/activity") },
  });
};

export const eventRegisteredEmail = (
  u: Recipient,
  e: { title: string; slug: string; startsAt: Date; endsAt: Date | null; mode: string; location: string | null; meetingUrl: string | null },
) =>
  render(u, `You're registered: ${e.title}`, {
    preheader: `${formatDateTime(e.startsAt)} IST`,
    heading: "See you there!",
    paragraphs: [`Hi ${firstName(u.name)}, you're registered for ${e.title}.`],
    details: [
      ["When", `${formatDateTime(e.startsAt)} IST`],
      ["Where", e.mode === "ONLINE" ? "Online" : `${e.location ?? ""}${e.mode === "HYBRID" ? " (also online)" : ""}`],
      ...(e.meetingUrl && e.mode !== "OFFLINE" ? ([["Join link", e.meetingUrl]] as Detail[]) : []),
    ],
    button: { label: "Event details", url: absoluteUrl(`/events/${e.slug}`) },
  });

export const contactAutoReplyEmail = (u: Recipient, subject: string) =>
  render(u, `We received your message: ${subject}`, {
    preheader: `We usually reply ${site.responseTime.toLowerCase()}.`,
    heading: "Thanks for contacting us",
    paragraphs: [`Hi ${firstName(u.name)}, we've received your message and will reply ${site.responseTime.toLowerCase()}.`, `For anything urgent, call or WhatsApp us on ${site.phones.join(" or ")}.`],
  });

export const contactAdminEmail = (admins: string[], m: { name: string; email: string; phone?: string; subject: string; message: string }) => ({
  ...render(admins, `[Contact] ${m.subject}`, {
    preheader: `From ${m.name}`,
    heading: "New message from the website",
    paragraphs: [`Reply to this email to answer ${m.name} directly.`],
    details: [["Name", m.name], ["Email", m.email], ...(m.phone ? ([["Phone", m.phone]] as Detail[]) : []), ["Subject", m.subject]],
    quote: m.message,
    button: { label: "Open messages", url: absoluteUrl("/admin/messages") },
  }),
  replyTo: m.email,
});

export const testEmail = (to: string) =>
  render(to, "She Learn test email", {
    preheader: "Your email settings work.",
    heading: "Email is working ✅",
    paragraphs: ["This is a test message from the She Learn admin console. Your SMTP settings are correct."],
  });
