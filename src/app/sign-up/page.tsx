import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import AuthForm from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/dashboard");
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
        <AuthForm mode="sign-up" next={next} />
      ) : (
        <div className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-6 sm:p-7 text-center">
          <p className="text-[15px] font-medium text-stone-900">Sign-ups are closed for now</p>
          <p className="mt-2 text-[13.5px] leading-relaxed text-stone-500">
            We&apos;re not accepting new accounts at the moment. Please check back soon.
          </p>
        </div>
      )}
    </AuthShell>
  );
}
