import 'reflect-metadata';
import { randomUUID } from 'crypto';
import { PrismaClient } from '@prisma/client';

/**
 * Real-Postgres check for the audit_log append-only trigger (migration 20261202120000).
 * RELEASE_BLOCKERS.md #2: "audit log not enforced append-only at the DB level" — this proves
 * the enforcement exists and behaves correctly, not just that the migration file was written.
 * Gated: needs TEST_DATABASE_URL pointing at a database with all migrations applied.
 */
const URL = process.env.TEST_DATABASE_URL;
const withDb = URL ? describe : describe.skip;
if (!URL) console.warn('[audit-log-immutable.spec] TEST_DATABASE_URL not set: the real-Postgres suite is SKIPPED');

withDb('audit_log is append-only at the database level', () => {
  let prisma: PrismaClient;
  let rowId: string;

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: URL } } });
    const row = await prisma.auditLog.create({ data: { actor: 'test@b.co', action: 'test.immutability', metadata: JSON.stringify({ x: 1 }) } });
    rowId = row.id;
  });

  afterAll(async () => {
    // Cleanup bypasses the app layer on purpose: deletes are blocked for everyone, including this
    // test, so the row is removed directly against the trigger function's own escape hatch — there
    // isn't one for delete, so we disable the trigger for this one statement instead.
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" DISABLE TRIGGER "audit_log_no_delete"');
    await prisma.auditLog.deleteMany({ where: { id: rowId } });
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" ENABLE TRIGGER "audit_log_no_delete"');
    await prisma.$disconnect();
  });

  it('rejects an UPDATE to actor/action/metadata', async () => {
    await expect(prisma.auditLog.update({ where: { id: rowId }, data: { action: 'tampered' } })).rejects.toThrow(/append-only/i);
  });

  it('rejects a DELETE', async () => {
    await expect(prisma.auditLog.delete({ where: { id: rowId } })).rejects.toThrow(/append-only/i);
  });

  it('still allows request_id to be cleared (the legitimate onDelete: SetNull path)', async () => {
    const reqId = `req_${randomUUID()}`;
    const projectId = (await prisma.project.findFirst({ select: { id: true } }))?.id;
    if (!projectId) throw new Error('fixture needs at least one existing project row to attach a throwaway request to');
    // A minimal, throwaway Request row this AuditLog entry can point at, then be freed from.
    await prisma.$executeRawUnsafe(
      `INSERT INTO "requests" (id, project_id, provider, model, tokens_in, tokens_out, total_tokens, cost_estimate, latency_ms, created_at)
       VALUES ($1, $2, 'OPENAI', 'gpt-4o', 0, 0, 0, 0, 0, now())`,
      reqId,
      projectId,
    );
    const linked = await prisma.auditLog.create({ data: { actor: 'test@b.co', action: 'test.linked', requestId: reqId } });

    await prisma.$executeRawUnsafe('DELETE FROM "requests" WHERE id = $1', reqId);

    const after = await prisma.auditLog.findUnique({ where: { id: linked.id } });
    expect(after?.requestId).toBeNull();

    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" DISABLE TRIGGER "audit_log_no_delete"');
    await prisma.auditLog.deleteMany({ where: { id: linked.id } });
    await prisma.$executeRawUnsafe('ALTER TABLE "audit_log" ENABLE TRIGGER "audit_log_no_delete"');
  });
});
