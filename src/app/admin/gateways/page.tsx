import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { adminView, getGatewayFresh } from "@/lib/billing/gateways";
import { activeKeyId } from "@/lib/billing/secretbox";
import { siteUrl } from "@/lib/billing/http";
import { GATEWAY_META } from "@/lib/billing/gateways-shared";
import { PROVIDERS } from "@/lib/billing/shared";
import { PageHeader } from "@/components/admin/ui";
import GatewaySettings from "@/components/admin/GatewaySettings";

export const metadata = { title: "Payment gateways" };

export default async function AdminGatewaysPage() {
  await requireAdmin();
  const [stripe, paddle, cryptomus, crypto, manual] = await Promise.all(PROVIDERS.map((p) => getGatewayFresh(p)));
  const gateways = {
    stripe: adminView(stripe as never),
    paddle: adminView(paddle as never),
    cryptomus: adminView(cryptomus as never),
    crypto: adminView(crypto as never),
    manual: adminView(manual as never),
  } as Parameters<typeof GatewaySettings>[0]["gateways"];
  const site = await siteUrl();
  const live = Object.values(gateways).filter((g) => g.enabled && !g.info.problem);

  return (
    <>
      <PageHeader
        title="Payment gateways"
        description={
          live.length
            ? `Customers can pay with: ${live.map((g) => GATEWAY_META[g.id].title).join(", ")}.`
            : "No gateway is live yet. Turn one on and add its keys to start taking payments."
        }
      />

      {activeKeyId() === "d" && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[0.8125rem] text-amber-950">
          <AlertTriangle size={17} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            API keys are encrypted with a key derived from your database URL because <code>APP_SECRET</code> isn&apos;t set. For
            stronger protection, add a long random <code>APP_SECRET</code> environment variable in Vercel, redeploy, and re-enter
            your keys here.
          </p>
        </div>
      )}

      <nav aria-label="Gateways" className="flex flex-wrap gap-1.5">
        {PROVIDERS.map((p) => (
          <Link key={p} href={`#${p}`} className="rounded-full bg-stone-100 px-3 py-1 text-[0.78125rem] font-medium text-stone-700 hover:bg-stone-200">
            {GATEWAY_META[p].title}
          </Link>
        ))}
      </nav>

      <GatewaySettings
        gateways={gateways}
        urls={{
          stripe: `${site}/api/webhooks/stripe`,
          paddle: `${site}/api/webhooks/paddle`,
          cryptomus: `${site}/api/webhooks/cryptomus`,
          paddleLink: `${site}/dashboard/billing`,
        }}
      />
    </>
  );
}
