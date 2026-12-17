import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/mailer";
import { expiryReminderEmail } from "@/lib/email/templates";

const REMIND_DAYS_BEFORE = 7;

/**
 * Emails learners whose course access ends within the next 7 days (once per
 * enrollment period). Called daily by Vercel Cron (see vercel.json), which sends
 * `Authorization: Bearer $CRON_SECRET`. Any other scheduler can call it the same way.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const until = new Date(now.getTime() + REMIND_DAYS_BEFORE * 24 * 60 * 60 * 1000);
  const due = await db.enrollment.findMany({
    where: { expiresAt: { gt: now, lte: until }, expiryReminderSentAt: null, completedAt: null, user: { isActive: true } },
    include: { user: { select: { name: true, email: true } }, course: { select: { title: true, slug: true } } },
    take: 200,
  });

  let sent = 0;
  for (const e of due) {
    const res = await sendEmail(expiryReminderEmail(e.user, e.course, e.expiresAt!));
    if (res.ok) {
      await db.enrollment.update({ where: { id: e.id }, data: { expiryReminderSentAt: new Date() } });
      sent++;
    }
  }
  return NextResponse.json({ due: due.length, sent });
}
