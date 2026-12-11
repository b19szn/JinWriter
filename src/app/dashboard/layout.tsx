import Link from "next/link";
import { Wrench } from "lucide-react";
import Header from "@/components/header/Header";
import AnnouncementBanner from "@/components/dashboard/AnnouncementBanner";
import { UserProvider } from "@/components/auth/UserProvider";
import { requireUser } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { getEntitlement, getUsageToday } from "@/lib/billing/entitlements";
import { getAffiliateByUser, getProgram } from "@/lib/affiliate/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Loads the user for the header. Access itself is enforced in each page with
  // requireUser(): layouts don't re-run on client navigation, so they can't be the gate.
  const user = await requireUser();
  const [{ maintenance, announcement }, ent, usage, aff, program] = await Promise.all([
    getSiteSettings(),
    getEntitlement(user.id),
    getUsageToday(user.id),
    getAffiliateByUser(user.id),
    getProgram(),
  ]);
  const affiliateMenu = aff?.status === "active" ? "Affiliate dashboard" : aff || program.applicationsOpen ? "Affiliate program" : null;
  const blocked = maintenance.enabled && !user.isAdmin;

  return (
    <UserProvider
      user={{
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        affiliateMenu,
        plan: {
          name: ent.plan.name,
          paid: ent.paid,
          humanizePerDay: ent.plan.humanize_per_day,
          scansPerDay: ent.plan.scans_per_day,
          writesPerDay: ent.plan.writes_per_day,
          wordsPerInput: ent.plan.words_per_input,
          usedHumanize: usage.humanize,
          usedScans: usage.scan,
          usedWrites: usage.write,
        },
      }}
    >
      <div className="flex h-screen flex-col overflow-hidden bg-paper">
        <Header />
        {maintenance.enabled && user.isAdmin && (
          <div className="flex flex-wrap items-center justify-center gap-x-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-[0.8125rem] text-amber-900">
            <Wrench size={14} className="shrink-0" aria-hidden="true" />
            <span>Maintenance mode is on. Only admins can use the dashboard.</span>
            <Link href="/admin/settings" className="font-medium underline underline-offset-2">
              Turn it off
            </Link>
          </div>
        )}
        {!blocked && announcement.enabled && announcement.text.trim() && (
          <AnnouncementBanner text={announcement.text} tone={announcement.tone} />
        )}
        <main className="flex flex-1 overflow-hidden">
          {blocked ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <div className="max-w-md text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Wrench size={22} aria-hidden="true" />
                </span>
                <h1 className="mt-5 text-[1.75rem] font-medium text-stone-900">We&apos;ll be right back</h1>
                <p className="mt-3 whitespace-pre-line text-[0.9375rem] leading-relaxed text-stone-600">
                  {maintenance.message}
                </p>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </UserProvider>
  );
}
