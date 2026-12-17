import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { ResetPasswordForm } from "@/components/forms/password-reset-forms";
import { LinkButton } from "@/components/ui/button";
import { isResetTokenValid } from "@/lib/password-reset";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const valid = await isResetTokenValid(token);

  return (
    <AuthShell
      title={valid ? "Set a new password" : "This link has expired"}
      subtitle={valid ? "Choose a new password for your She Learn account." : "Reset links work once and expire after 60 minutes."}
    >
      {valid ? <ResetPasswordForm token={token} /> : <LinkButton href="/forgot-password" size="lg" className="w-full">Request a new link</LinkButton>}
    </AuthShell>
  );
}
