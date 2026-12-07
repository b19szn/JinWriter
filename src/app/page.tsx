import PublicNav from "@/components/landing/PublicNav";
import HeroSection from "@/components/landing/HeroSection";
import LandingPlayground from "@/components/landing/LandingPlayground";
import FeaturesSection from "@/components/landing/FeaturesSection";
import CompetitorComparison from "@/components/landing/CompetitorComparison";
import PricingSection from "@/components/landing/PricingSection";
import FAQSection from "@/components/landing/FAQSection";
import FooterSection from "@/components/landing/FooterSection";
import { hasSessionCookie } from "@/lib/auth/session";
import { getPlans } from "@/lib/billing/plans";

export default async function Home() {
  const [signedIn, plans] = await Promise.all([hasSessionCookie(), getPlans()]);
  return (
    <div className="min-h-screen bg-paper text-stone-900 selection:bg-ink-500/20 selection:text-ink-900">
      {/* Top Navbar */}
      <PublicNav signedIn={signedIn} />

      {/* Main Landing Page Flow */}
      <main>
        <HeroSection />
        <LandingPlayground />
        <FeaturesSection />
        <CompetitorComparison />
        <PricingSection plans={plans} signedIn={signedIn} />
        <FAQSection />
      </main>

      {/* Footer */}
      <FooterSection />
    </div>
  );
}
