import crypto from "node:crypto";
import { db } from "@/lib/db";

/** Only the SHA-256 of a reset token is stored; the raw token lives in the email link. */
export const hashResetToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** Whether a reset link can still be used (unused, not expired, account active). */
export async function isResetTokenValid(token: string) {
  if (!token) return false;
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    include: { user: { select: { isActive: true } } },
  });
  return Boolean(row && !row.usedAt && row.expiresAt > new Date() && row.user.isActive);
}
