import PublicNav from "@/components/landing/PublicNav";
import HeroSection from "@/components/landing/HeroSection";
import LandingPlayground from "@/components/landing/LandingPlayground";
import FeaturesSection from "@/components/landing/FeaturesSection";
import CompetitorComparison from "@/components/landing/CompetitorComparison";
import PricingSection from "@/components/landing/PricingSection";
import FAQSection from "@/components/landing/FAQSection";
import FooterSection from "@/components/landing/FooterSection";
import { getPlans } from "@/lib/billing/plans";

// Static and cached at the edge; rebuilt at most every 5 minutes, and immediately when an
// admin saves a plan (revalidatePath in the plan actions). Signed-in UI is decided in the browser.
export const revalidate = 300;

export default async function Home() {
  const plans = await getPlans();
  return (
    <div className="min-h-screen bg-paper text-stone-900 selection:bg-ink-500/20 selection:text-ink-900">
      {/* Top Navbar */}
      <PublicNav />

      {/* Main Landing Page Flow */}
      <main>
        <HeroSection />
        <LandingPlayground />
        <FeaturesSection />
        <CompetitorComparison />
        <PricingSection plans={plans} />
        <FAQSection />
      </main>

      {/* Footer */}
      <FooterSection />
    </div>
  );
}
