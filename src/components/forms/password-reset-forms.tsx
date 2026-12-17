"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Field, Input } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { requestPasswordResetAction, resetPasswordAction } from "@/app/actions/auth";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, null);

  if (state?.ok) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center">
        <MailCheck className="mx-auto h-10 w-10 text-primary" />
        <p className="text-sm text-muted-foreground">{state.message}</p>
        <p className="text-xs text-muted-foreground">The link expires in 60 minutes.</p>
        <Link href="/login" className={buttonClass("outline", "md", "w-full")}>
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{state.error}</p> : null}
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null} Send reset link
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, null);

  if (state?.ok) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <p className="font-semibold">{state.message}</p>
        <Link href="/login" className={buttonClass("primary", "lg", "w-full")}>
          Log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {state?.error ? <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{state.error}</p> : null}
      <input type="hidden" name="token" value={token} />
      <Field label="New password" htmlFor="password" hint="At least 8 characters, with a letter and a number." error={state?.fieldErrors?.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm">
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null} Set new password
      </button>
    </form>
  );
}
