import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ReconcileAttemptDto } from '../src/modules/audit/audit.dto';
import { DecideRecommendationDto } from '../src/modules/insights/insights.dto';
import { RotateSecretDto, MarkReadDto } from '../src/modules/notifications/notifications.dto';

/**
 * RELEASE_BLOCKERS.md #7: these four endpoints took untyped bodies, bypassing the global
 * ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }) entirely. Proves the new DTOs
 * actually validate — an unknown property or a malformed value is now rejected at the edge.
 */
const errorsFor = async (cls: any, body: Record<string, unknown>) =>
  (await validate(plainToInstance(cls, body), { whitelist: true, forbidNonWhitelisted: true })).map((e) => e.property);

describe('previously-untyped endpoint bodies now validate', () => {
  it('ReconcileAttemptDto: rejects an unknown status and an extra field; accepts a valid body', async () => {
    expect(await errorsFor(ReconcileAttemptDto, { status: 'MADE_UP' })).toContain('status');
    expect(await errorsFor(ReconcileAttemptDto, { status: 'CHARGED_CONFIRMED', costUsd: 1.5, extra: 'nope' })).toContain('extra');
    expect(await errorsFor(ReconcileAttemptDto, { status: 'CHARGED_CONFIRMED', costUsd: 1.5, note: 'ok' })).toEqual([]);
  });

  it('DecideRecommendationDto: requires a known action; rejects an extra field', async () => {
    expect(await errorsFor(DecideRecommendationDto, {})).toContain('action');
    expect(await errorsFor(DecideRecommendationDto, { action: 'delete_everything' })).toContain('action');
    expect(await errorsFor(DecideRecommendationDto, { action: 'dismiss', bogus: 1 })).toContain('bogus');
    expect(await errorsFor(DecideRecommendationDto, { action: 'acknowledge', note: 'fine' })).toEqual([]);
  });

  it('RotateSecretDto: caps graceHours and rejects a non-boolean immediate', async () => {
    expect(await errorsFor(RotateSecretDto, { graceHours: 9999 })).toContain('graceHours');
    expect(await errorsFor(RotateSecretDto, { immediate: 'yes' })).toContain('immediate');
    expect(await errorsFor(RotateSecretDto, { immediate: true, graceHours: 24 })).toEqual([]);
  });

  it('MarkReadDto: caps the array size and rejects non-string entries', async () => {
    expect(await errorsFor(MarkReadDto, { ids: Array.from({ length: 201 }, (_, i) => `id${i}`) })).toContain('ids');
    expect(await errorsFor(MarkReadDto, { ids: [1, 2] })).toContain('ids');
    expect(await errorsFor(MarkReadDto, { ids: ['a', 'b'] })).toEqual([]);
    expect(await errorsFor(MarkReadDto, {})).toEqual([]); // ids is optional
  });
});
