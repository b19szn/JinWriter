"use client";

import Link from "next/link";
import Logo from "@/components/brand/Logo";
import { ArrowRight } from "lucide-react";

export default function FooterSection() {
  return (
    <>
      {/* Bottom CTA */}
      <section className="relative py-24 lg:py-32 bg-white border-t border-stone-200/80">
        <div className="relative mx-auto max-w-2xl px-6 text-center space-y-4">
          <h2 className="text-[2rem] sm:text-[2.5rem] font-medium text-stone-900 leading-tight">
            Ready to Humanize Your Writing?
          </h2>
          <p className="text-[0.96875rem] text-stone-600 font-medium">
            Join thousands of writers who use JinWriter to humanize their AI content with 100% bypass guaranteed.
          </p>
          <div className="pt-4">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-full bg-ink-700 px-7 py-3.5 text-[0.90625rem] font-semibold text-white hover:bg-ink-800 transition-colors"
            >
              Get Started for Free
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-paper">
        <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <Logo href="/" size="sm" className="flex items-center gap-2.5 mb-4" />
              <p className="text-[0.75rem] text-stone-600 leading-relaxed font-medium">
                JinWriter rewrites AI-generated content so it reads naturally human, polished, and undetectable.
              </p>
            </div>

            {/* Product */}
            <div>
              <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-stone-500 mb-3">
                Product
              </h4>
              <ul className="space-y-2">
                {[
                  { name: "Sign In", href: "/sign-in" },
                  { name: "Sign Up", href: "/sign-up" },
                  { name: "Changelog", href: "#features" },
                  { name: "FAQ", href: "#faq" },
                ].map((item) => (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className="text-[0.8125rem] font-medium text-stone-600 hover:text-stone-900 transition-colors"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-stone-500 mb-3">
                Legal
              </h4>
              <ul className="space-y-2">
                {[
                  "Privacy Policy",
                  "Terms and Conditions",
                  "Disclaimer",
                  "Refund Policy",
                ].map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-[0.8125rem] font-medium text-stone-600 hover:text-stone-900 transition-colors"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="text-[0.6875rem] font-bold uppercase tracking-wider text-stone-500 mb-3">
                Support
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="mailto:contact@jinwriter.ai"
                    className="text-[0.8125rem] font-medium text-stone-600 hover:text-stone-900 transition-colors"
                  >
                    contact@jinwriter.ai
                  </a>
                </li>
                <li className="text-[0.8125rem] font-medium text-stone-600">+1 (307) 998-3768</li>
                <li className="text-[0.71875rem] text-stone-500 font-medium leading-relaxed">
                  Monday–Friday, 9:00 AM–5:00 PM MT
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-10 border-t border-stone-200 pt-6 text-center">
            <p className="text-[0.75rem] font-medium text-stone-500">
              © 2026 JinWriter, a service of AiVantage LLC. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
