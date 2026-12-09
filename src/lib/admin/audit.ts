import "server-only";
import type { Sql, TransactionSql } from "postgres";
import type { CurrentUser } from "@/lib/auth/session";

/** Every action the admin panel can record. Labels are shown in the audit log. */
export const AUDIT_ACTIONS = {
  "user.make_admin": "Granted admin",
  "user.remove_admin": "Removed admin",
  "user.suspend": "Suspended user",
  "user.unsuspend": "Restored user",
  "user.unlock": "Unlocked sign-in",
  "user.sign_out_all": "Signed out everywhere",
  "user.update_profile": "Edited profile",
  "user.set_password": "Set new password",
  "user.delete": "Deleted user",
  "session.revoke": "Revoked a session",
  "sessions.purge_expired": "Cleared expired sessions",
  "settings.update": "Changed site settings",
  "auth.google_update": "Changed Google sign-in",
  "user.set_plan": "Changed plan",
  "plan.update": "Edited a plan",
  "plan.create": "Added a plan",
  "gateway.update": "Changed a payment gateway",
  "gateway.webhook": "Set up a webhook",
  "payment.approve": "Approved a payment",
  "payment.reject": "Rejected a payment",
  "payment.refund": "Recorded a refund",
  "payment.verify_tx": "Verified a crypto payment",
  "ai.provider_create": "Added an AI provider",
  "ai.provider_update": "Changed an AI provider",
  "ai.provider_delete": "Deleted an AI provider",
  "ai.model_create": "Added an AI model",
  "ai.model_update": "Changed an AI model",
  "ai.model_delete": "Deleted an AI model",
  "ai.detector_update": "Changed the AI Detector settings",
  "ai.humanizer_update": "Changed the AI Humanizer settings",
  "affiliate.program_update": "Changed affiliate program",
  "affiliate.create": "Added an affiliate",
  "affiliate.status": "Changed affiliate status",
  "affiliate.terms": "Changed affiliate terms",
  "affiliate.delete": "Deleted an affiliate",
  "affiliate.link": "Changed an affiliate link",
  "affiliate.referrer": "Changed a customer's referrer",
  "affiliate.commission": "Reviewed a commission",
  "affiliate.adjustment": "Added a commission adjustment",
  "affiliate.payout_paid": "Paid an affiliate",
  "affiliate.payout_rejected": "Rejected a payout request",
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export const auditLabel = (action: string) => AUDIT_ACTIONS[action as AuditAction] ?? action;

// Either the pool or a transaction.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type SqlLike = Sql<{}> | TransactionSql<{}>;

/** Record an admin action. Pass the transaction's `sql` so the entry commits with the change. */
export async function writeAudit(
  sql: SqlLike,
  actor: CurrentUser,
  action: AuditAction,
  target: { id?: string | null; label?: string | null } = {},
  details: Record<string, unknown> = {}
): Promise<void> {
  await sql`
    insert into admin_audit_log (actor_id, actor_email, action, target_id, target_label, details)
    values (${actor.id}, ${actor.email}, ${action}, ${target.id ?? null}, ${target.label ?? null},
            ${sql.json(details as Parameters<SqlLike["json"]>[0])})
  `;
}
