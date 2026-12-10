import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import FAQList from "@/components/faq/FAQList";

export const metadata = { title: "FAQ | JinWriter" };

export default async function FAQPage() {
  await requireUser();
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-10 lg:py-14">
        <header className="mb-8">
          <h1 className="text-[32px] font-medium leading-tight text-stone-900">Frequently asked questions</h1>
          <p className="mt-2 text-[15px] text-stone-500">Everything you need to know about JinWriter.</p>
        </header>
        <FAQList />
        <p className="mt-8 text-[13.5px] text-stone-500">
          Questions about your plan or a payment? See{" "}
          <Link href="/dashboard/billing" className="font-medium text-ink-700 hover:text-ink-800">
            Plans &amp; billing
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
