import crypto from "node:crypto";
import { db } from "@/lib/db";
import { queueEmail } from "@/lib/email/mailer";
import { certificateEmail, enrollmentEmail } from "@/lib/email/templates";
import type { SessionUser } from "@/lib/session";

/** Course with its full curriculum, ordered. */
export async function getCourseCurriculum(courseId: string) {
  return db.section.findMany({
    where: { courseId },
    orderBy: { position: "asc" },
    include: {
      lessons: { orderBy: { position: "asc" } },
      quizzes: { orderBy: { createdAt: "asc" }, include: { _count: { select: { questions: true } } } },
      assignments: { orderBy: { createdAt: "asc" } },
    },
  });
}

/** Enrollments give access for this many days (renewable by enrolling again). */
export const ENROLLMENT_VALIDITY_DAYS = 365;

export function newExpiry(from = new Date()) {
  return new Date(from.getTime() + ENROLLMENT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
}

export function isEnrollmentActive(e: { expiresAt: Date | null } | null | undefined) {
  return Boolean(e && (!e.expiresAt || e.expiresAt > new Date()));
}

/** Whether a user can open the learning player for a course (staff always; learners while enrollment is valid). */
export async function canAccessCourse(user: SessionUser, course: { id: string; tutorId: string }) {
  if (user.role === "ADMIN" || course.tutorId === user.id) return true;
  const enrollment = await db.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    select: { expiresAt: true },
  });
  return isEnrollmentActive(enrollment);
}

export async function getCourseProgress(userId: string, courseId: string) {
  const [totalLessons, completedLessons] = await Promise.all([
    db.lesson.count({ where: { section: { courseId } } }),
    db.lessonProgress.count({ where: { userId, lesson: { section: { courseId } } } }),
  ]);
  return {
    totalLessons,
    completedLessons,
    percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
  };
}

function newCertificateCode() {
  const year = new Date().getFullYear();
  return `SHE-${year}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

/**
 * A course is complete when every lesson is marked done and every quiz has
 * at least one passing attempt. On completion the enrollment is stamped and,
 * if the course offers one, a certificate is issued (idempotent).
 */
export async function evaluateCompletion(userId: string, courseId: string) {
  const [progress, quizzes, enrollment, course] = await Promise.all([
    getCourseProgress(userId, courseId),
    db.quiz.findMany({
      where: { section: { courseId } },
      select: { id: true, attempts: { where: { userId, passed: true }, select: { id: true }, take: 1 } },
    }),
    db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } }),
    db.course.findUnique({ where: { id: courseId }, select: { certificateOn: true } }),
  ]);
  if (!enrollment || !course) return { completed: false, certificateCode: null as string | null };

  const allQuizzesPassed = quizzes.every((q) => q.attempts.length > 0);
  const completed = progress.totalLessons > 0 && progress.completedLessons >= progress.totalLessons && allQuizzesPassed;
  if (!completed) return { completed: false, certificateCode: null };

  if (!enrollment.completedAt) {
    await db.enrollment.update({ where: { id: enrollment.id }, data: { completedAt: new Date() } });
  }
  let certificateCode: string | null = null;
  if (course.certificateOn) {
    const existing = await db.certificate.findUnique({ where: { userId_courseId: { userId, courseId } } });
    if (existing) {
      certificateCode = existing.code;
    } else {
      const cert = await db.certificate
        .create({ data: { userId, courseId, code: newCertificateCode() }, include: { user: true, course: { select: { title: true } } } })
        .catch(() => null); // a concurrent request created it first
      if (cert) {
        certificateCode = cert.code;
        queueEmail(certificateEmail(cert.user, cert.course, cert.code));
      } else {
        certificateCode = (await db.certificate.findUnique({ where: { userId_courseId: { userId, courseId } } }))?.code ?? null;
      }
    }
  }
  return { completed: true, certificateCode };
}

/**
 * Enroll a user, or renew an expired enrollment for another validity period,
 * and email a confirmation (with a receipt for paid enrollments).
 * Re-calling while the enrollment is still active leaves it unchanged and sends
 * nothing — payment verification and the webhook can both call this safely.
 */
export async function enrollUser(userId: string, courseId: string, payment?: { amount: number; paymentId: string | null }) {
  const existing = await db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } });
  if (existing && isEnrollmentActive(existing)) return existing;

  let enrollment;
  if (existing) {
    enrollment = await db.enrollment.update({ where: { id: existing.id }, data: { expiresAt: newExpiry(), expiryReminderSentAt: null } });
  } else {
    try {
      enrollment = await db.enrollment.create({ data: { userId, courseId, expiresAt: newExpiry() } });
    } catch {
      // concurrent verify + webhook: the other request created it (and sends the email)
      return db.enrollment.findUniqueOrThrow({ where: { userId_courseId: { userId, courseId } } });
    }
  }

  const [user, course] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    db.course.findUnique({ where: { id: courseId }, select: { title: true, slug: true } }),
  ]);
  if (user && course) {
    queueEmail(enrollmentEmail(user, course, enrollment.expiresAt, payment ? { ...payment, renewal: Boolean(existing) } : undefined));
  }
  return enrollment;
}

/** Rating summaries for many courses in one query. */
export async function getRatings(courseIds: string[]) {
  if (!courseIds.length) return new Map<string, { avg: number; count: number }>();
  const rows = await db.review.groupBy({
    by: ["courseId"],
    where: { courseId: { in: courseIds } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.courseId, { avg: r._avg.rating ?? 0, count: r._count._all }]));
}
