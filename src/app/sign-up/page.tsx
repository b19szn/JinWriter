import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import AuthForm from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";
import { GOOGLE_ERRORS, googleSignInAvailable } from "@/lib/auth/google";
import { getSiteSettings } from "@/lib/settings";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  if (await getCurrentUser()) redirect("/dashboard");
  const google = await googleSignInAvailable();
  const initialError = error ? GOOGLE_ERRORS[error] : undefined;
  const { signupsEnabled } = await getSiteSettings();

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free plan available. No credit card required."
      switchText="Already have an account?"
      switchLabel="Sign in"
      switchHref={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}
    >
      {signupsEnabled ? (
        <AuthForm mode="sign-up" next={next} google={google} initialError={initialError} />
      ) : (
        <div className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-6 sm:p-7 text-center">
          <p className="text-[0.9375rem] font-medium text-stone-900">Sign-ups are closed for now</p>
          <p className="mt-2 text-[0.84375rem] leading-relaxed text-stone-500">
            We&apos;re not accepting new accounts at the moment. Please check back soon.
          </p>
        </div>
      )}
    </AuthShell>
  );
}
