import { EncryptionService } from '../src/modules/encryption/encryption.service';

function makeService(masterKey: string, previous: string[] = []): EncryptionService {
  const config: Record<string, any> = {
    encryptionMasterKey: masterKey,
    encryptionMasterKeyPrevious: previous,
    jwt: { accessSecret: 'pepper' },
  };
  return new EncryptionService({ get: (path: string) => path.split('.').reduce((v, k) => v?.[k], config) } as any);
}

describe('EncryptionService key rotation', () => {
  it('decrypts with the current key', () => {
    const svc = makeService('key-v2');
    const encrypted = svc.encryptApiKey('sk-live-secret');
    expect(svc.decryptApiKey(encrypted)).toBe('sk-live-secret');
  });

  it('decrypts a row encrypted under a retired key once it is listed as previous', () => {
    const oldSvc = makeService('key-v1');
    const encryptedUnderOldKey = oldSvc.encryptApiKey('sk-live-secret');

    // rotation: ENCRYPTION_MASTER_KEY is now v2, v1 kept as previous for decrypt-only
    const rotatedSvc = makeService('key-v2', ['key-v1']);
    expect(rotatedSvc.decryptApiKey(encryptedUnderOldKey)).toBe('sk-live-secret');
  });

  it('fails safely (empty string, not garbage) when no known key matches', () => {
    const oldSvc = makeService('key-v1');
    const encryptedUnderOldKey = oldSvc.encryptApiKey('sk-live-secret');

    // v1 was dropped from previous keys without re-encrypting first — the row is now unreadable
    const rotatedSvc = makeService('key-v2', ['key-v3']);
    expect(rotatedSvc.decryptApiKey(encryptedUnderOldKey)).toBe('');
  });

  it('new writes always encrypt under the current key, never a previous one', () => {
    const svc = makeService('key-v2', ['key-v1']);
    const encrypted = svc.encryptApiKey('sk-live-secret');

    // a service that only knows key-v1 (no v2) must NOT be able to read a fresh write
    const onlyOldKey = makeService('key-v1');
    expect(onlyOldKey.decryptApiKey(encrypted)).toBe('');
  });
});
