import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";

export type AuditActor =
  | { type: "admin" | "client"; id: string }
  | { type: "system"; id?: undefined };

export type AuditEntry = {
  actor: AuditActor;
  /** Dotted event name, e.g. "auth.login_succeeded", "invite.sent", "approval.approved". */
  action: string;
  target?: { type: string; id: string };
  metadata?: Prisma.InputJsonObject;
};

/**
 * Appends one audit_logs row. Pass the transaction client as `tx` to write the
 * entry atomically with the change it describes, so neither exists without
 * the other.
 */
export async function writeAudit(
  entry: AuditEntry,
  tx: Pick<Prisma.TransactionClient, "auditLog"> = db,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorType: entry.actor.type,
      actorId: entry.actor.id ?? null,
      action: entry.action,
      targetType: entry.target?.type ?? null,
      targetId: entry.target?.id ?? null,
      metadata: entry.metadata,
    },
  });
}
