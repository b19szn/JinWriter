import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import AuthForm from "@/components/auth/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to use the Humanizer, AI Detector and AI Writer."
      switchText="Don't have an account?"
      switchLabel="Sign up"
      switchHref={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}
    >
      <AuthForm mode="sign-in" next={next} />
    </AuthShell>
  );
}
