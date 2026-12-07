import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getPlans } from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/shared";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import PlanEditor from "@/components/admin/PlanEditor";
import NewPlanForm from "@/components/admin/NewPlanForm";

export const metadata = { title: "Plans & pricing" };

export default async function AdminPlansPage() {
  await requireAdmin();
  const [plans, counts] = await Promise.all([
    getPlans(),
    db()<{ plan_id: string; n: number }[]>`
      select plan_id, count(*)::int as n from users
      where plan_id <> 'free' and (plan_expires_at is null or plan_expires_at > now())
      group by plan_id
    `,
  ]);
  const byPlan = new Map(counts.map((c) => [c.plan_id, c.n]));

  return (
    <>
      <PageHeader
        title="Plans & pricing"
        description="Prices, daily limits and features. Changes show on the pricing page and apply to everyone on the plan right away."
        actions={<NewPlanForm />}
      />
      <div className="space-y-6">
        {plans.map((p) => (
          <Card
            key={p.id}
            title={p.name}
            description={
              p.id === "free"
                ? "Default plan"
                : `${formatUsd(p.price_month_cents)}/month${p.price_year_cents ? ` · ${formatUsd(p.price_year_cents)}/year` : ""}`
            }
            action={
              <span className="flex gap-1.5">
                {p.highlighted && <Badge tone="ink">Popular</Badge>}
                {p.active ? <Badge tone="green">For sale</Badge> : <Badge>Hidden</Badge>}
              </span>
            }
          >
            <PlanEditor plan={p} subscribers={byPlan.get(p.id) ?? 0} />
          </Card>
        ))}
      </div>
    </>
  );
}
