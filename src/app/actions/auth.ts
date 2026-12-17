"use server";

import crypto from "node:crypto";
import { hashResetToken as hashToken } from "@/lib/password-reset";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { AuthError as NextAuthError, CredentialsSignin } from "next-auth";
import { db } from "@/lib/db";
import { signIn } from "@/lib/auth";
import { runAction, UserFacingError, type ActionState } from "@/lib/actions";
import { passwordRule } from "@/lib/validators";
import { queueEmail } from "@/lib/email/mailer";
import { absoluteUrl, passwordChangedEmail, passwordResetEmail, welcomeEmail } from "@/lib/email/templates";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  email: z.email("Enter a valid email").transform((e) => e.toLowerCase().trim()),
  phone: z.string().trim().max(20).optional(),
  password: passwordRule,
});

/** Signs in on the server (sets the session cookie) — avoids client-side CSRF round trips. */
async function credentialsSignIn(email: string, password: string): Promise<ActionState> {
  try {
    await signIn("credentials", { email, password, redirect: false });
    return { ok: true };
  } catch (err) {
    if (err instanceof CredentialsSignin && err.code === "inactive") {
      return { ok: false, error: "Your account has been deactivated. Please contact support." };
    }
    if (err instanceof NextAuthError) return { ok: false, error: "Incorrect email or password." };
    throw err;
  }
}

export async function loginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { ok: false, error: "Enter your email and password." };
  return credentialsSignIn(email, password);
}

export async function registerAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const result = await runAction(async () => {
    const data = registerSchema.parse({
      name: form.get("name"),
      email: form.get("email"),
      phone: form.get("phone") || undefined,
      password: form.get("password"),
    });
    if (form.get("terms") !== "on") throw new UserFacingError("Please accept the terms to continue.");
    const exists = await db.user.findUnique({ where: { email: data.email } });
    if (exists) throw new UserFacingError("An account with this email already exists. Please log in.");
    await db.user.create({
      data: { name: data.name, email: data.email, phone: data.phone, passwordHash: await bcrypt.hash(data.password, 12), role: "LEARNER" },
    });
    queueEmail(welcomeEmail({ name: data.name, email: data.email }));
  });
  if (!result?.ok) return result;
  const signedIn = await credentialsSignIn(String(form.get("email")), String(form.get("password")));
  return signedIn?.ok ? { ok: true, message: "Welcome to She Learn!" } : signedIn;
}

// ---------- forgot / reset password ----------

const RESET_MINUTES = 60;
const MAX_RESETS_PER_HOUR = 5;

/**
 * Emails a single-use reset link. Always answers the same way, so the form
 * can't be used to find out which emails have accounts.
 */
export async function requestPasswordResetAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const done: ActionState = { ok: true, message: "If an account exists for that email, we've sent a reset link. Check your inbox and spam folder." };
  const parsed = z.email().safeParse(String(form.get("email") ?? "").toLowerCase().trim());
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };

  const user = await db.user.findUnique({ where: { email: parsed.data }, select: { id: true, name: true, email: true, isActive: true } });
  if (!user || !user.isActive) return done;

  const recent = await db.passwordResetToken.count({ where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } });
  if (recent >= MAX_RESETS_PER_HOUR) return done;

  const token = crypto.randomBytes(32).toString("base64url");
  await db.passwordResetToken.create({
    data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000) },
  });
  queueEmail(passwordResetEmail(user, absoluteUrl(`/reset-password?token=${token}`), RESET_MINUTES));
  return done;
}

export async function resetPasswordAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return runAction(async () => {
    const token = String(form.get("token") ?? "");
    const password = passwordRule.parse(form.get("password"));
    if (password !== form.get("confirm")) throw new UserFacingError("The two passwords don't match.");

    const row = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!row || row.usedAt || row.expiresAt <= new Date() || !row.user.isActive) {
      throw new UserFacingError("This reset link has expired or was already used. Request a new one.");
    }
    const now = new Date();
    await db.$transaction([
      db.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12), passwordChangedAt: now } }),
      // the used link and any other open links stop working
      db.passwordResetToken.updateMany({ where: { userId: row.userId, usedAt: null }, data: { usedAt: now } }),
    ]);
    queueEmail(passwordChangedEmail(row.user));
    return { ok: true, message: "Password updated. You can now log in." };
  });
}
