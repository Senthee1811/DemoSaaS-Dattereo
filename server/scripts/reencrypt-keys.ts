/**
 * Ops script: `npm run reencrypt:keys`
 *
 * Run after rotating ENCRYPTION_MASTER_KEY (with the old key kept in
 * ENCRYPTION_MASTER_KEY_PREVIOUS so decrypt still works). Re-encrypts every stored secret under
 * the *current* master key, so you can eventually drop the old key from
 * ENCRYPTION_MASTER_KEY_PREVIOUS once nothing references it anymore.
 *
 * Idempotent: safe to run again (rows already on the current key are just re-encrypted to a new
 * ciphertext with the same key, which is harmless).
 */
import { PrismaClient } from '@prisma/client';
import configuration from '../src/config/configuration';
import { EncryptionService } from '../src/modules/encryption/encryption.service';

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv').config();
} catch {
  /* env vars may already be set by the shell */
}

function configGet<T>(config: Record<string, any>, path: string): T {
  return path.split('.').reduce((v, k) => (v == null ? v : v[k]), config);
}

async function main() {
  const config = configuration();
  const encryption = new EncryptionService({ get: (path: string) => configGet(config as any, path) } as any);
  const prisma = new PrismaClient();
  let touched = 0;
  let skipped = 0;

  try {
    const providerKeys = await prisma.providerApiKey.findMany({ select: { id: true, encryptedKey: true } });
    for (const row of providerKeys) {
      const plaintext = encryption.decryptApiKey(row.encryptedKey);
      if (!plaintext) {
        skipped++;
        continue;
      }
      await prisma.providerApiKey.update({ where: { id: row.id }, data: { encryptedKey: encryption.encryptApiKey(plaintext) } });
      touched++;
    }

    const alertConfigs = await prisma.alertConfig.findMany({ select: { id: true, slackWebhookUrl: true } });
    for (const row of alertConfigs) {
      if (!row.slackWebhookUrl) continue;
      const plaintext = encryption.decryptApiKey(row.slackWebhookUrl);
      if (!plaintext) {
        skipped++;
        continue;
      }
      await prisma.alertConfig.update({ where: { id: row.id }, data: { slackWebhookUrl: encryption.encryptApiKey(plaintext) } });
      touched++;
    }

    const channels = await prisma.notificationChannel.findMany({ select: { id: true, encryptedConfig: true } });
    for (const row of channels) {
      const plaintext = encryption.decryptApiKey(row.encryptedConfig);
      if (!plaintext) {
        skipped++;
        continue;
      }
      await prisma.notificationChannel.update({ where: { id: row.id }, data: { encryptedConfig: encryption.encryptApiKey(plaintext) } });
      touched++;
    }

    console.log(`Re-encrypted ${touched} row(s) under the current master key. ${skipped} row(s) could not be decrypted with any known key (left untouched — check them by hand).`);
    if (skipped > 0) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
