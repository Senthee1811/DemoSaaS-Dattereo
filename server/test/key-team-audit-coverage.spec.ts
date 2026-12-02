import { KeysService } from '../src/modules/keys/keys.service';
import { TeamService } from '../src/modules/team/team.service';

/** RELEASE_BLOCKERS.md #2: key rotation/revocation and role changes must write an AuditLog row. */
describe('key and team actions write an audit log entry', () => {
  it('storeProviderKey writes key.provider.created', async () => {
    const auditCreate = jest.fn(async () => ({}));
    const prisma: any = {
      project: { findFirst: async () => ({ id: 'p1' }) },
      providerApiKey: { create: async ({ data }: any) => ({ id: 'k1', createdAt: new Date(), ...data }) },
      auditLog: { create: auditCreate },
    };
    const encryption: any = { encryptApiKey: (k: string) => `enc:${k}`, maskApiKey: (k: string) => `${k.slice(0, 3)}...` };
    const svc = new KeysService(prisma, encryption, {} as any);

    await svc.storeProviderKey({ projectId: 'p1', provider: 'OPENAI', keyName: 'k', plainKey: 'sk-x' }, 'o1', 'actor@b.co');

    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ orgId: 'o1', actor: 'actor@b.co', action: 'key.provider.created' }) });
  });

  it('generateGatewayKey writes key.gateway.created', async () => {
    const auditCreate = jest.fn(async () => ({}));
    const prisma: any = {
      project: { findFirst: async () => ({ id: 'p1' }) },
      gatewayApiKey: { create: async ({ data }: any) => ({ id: 'gk1', createdAt: new Date(), ...data }) },
      auditLog: { create: auditCreate },
    };
    const encryption: any = { generateGatewaySecret: () => ({ secret: 'sg_live_x', keyPrefix: 'sg_live_x', hashedSecret: 'h' }) };
    const svc = new KeysService(prisma, encryption, {} as any);

    await svc.generateGatewayKey({ projectId: 'p1', keyName: 'k' }, 'o1', 'actor@b.co');

    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ orgId: 'o1', actor: 'actor@b.co', action: 'key.gateway.created' }) });
  });

  it('revokeKey (PROVIDER) writes key.provider.revoked', async () => {
    const auditCreate = jest.fn(async () => ({}));
    const prisma: any = {
      providerApiKey: {
        findFirst: async () => ({ id: 'k1', provider: 'OPENAI', projectId: 'p1' }),
        delete: async () => ({}),
      },
      auditLog: { create: auditCreate },
    };
    const svc = new KeysService(prisma, {} as any, { isConnected: false } as any);

    await svc.revokeKey('k1', 'PROVIDER', 'o1', 'actor@b.co');

    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ orgId: 'o1', actor: 'actor@b.co', action: 'key.provider.revoked' }) });
  });

  it('revokeKey (GATEWAY) writes key.gateway.revoked', async () => {
    const auditCreate = jest.fn(async () => ({}));
    const prisma: any = {
      gatewayApiKey: {
        findFirst: async () => ({ id: 'gk1', hashedSecret: 'h', projectId: 'p1' }),
        delete: async () => ({}),
      },
      auditLog: { create: auditCreate },
    };
    const svc = new KeysService(prisma, {} as any, { isConnected: false } as any);

    await svc.revokeKey('gk1', 'GATEWAY', 'o1', 'actor@b.co');

    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ orgId: 'o1', actor: 'actor@b.co', action: 'key.gateway.revoked' }) });
  });

  it('updateRole writes team.member.role_changed', async () => {
    const auditCreate = jest.fn(async () => ({}));
    const prisma: any = {
      user: {
        findFirst: async () => ({ id: 'u2', orgId: 'o1', role: 'MEMBER' }),
        update: async () => ({ id: 'u2', name: 'Bob', email: 'bob@b.co', role: 'ADMIN' }),
      },
      auditLog: { create: auditCreate },
    };
    const svc = new TeamService(prisma, {} as any, {} as any);

    await svc.updateRole('u2', 'ADMIN', { id: 'u1', orgId: 'o1', name: 'Alice', email: 'alice@b.co', role: 'OWNER' } as any);

    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ orgId: 'o1', actor: 'alice@b.co', action: 'team.member.role_changed', metadata: expect.stringContaining('"toRole":"ADMIN"') }),
    });
  });

  it('a logging failure (missing auditLog on the stub) never blocks the real action', async () => {
    const prisma: any = {
      project: { findFirst: async () => ({ id: 'p1' }) },
      providerApiKey: { create: async ({ data }: any) => ({ id: 'k1', createdAt: new Date(), ...data }) },
      // no `auditLog` at all — simulates an incomplete test double or a real outage
    };
    const encryption: any = { encryptApiKey: (k: string) => `enc:${k}`, maskApiKey: (k: string) => `${k.slice(0, 3)}...` };
    const svc = new KeysService(prisma, encryption, {} as any);

    await expect(svc.storeProviderKey({ projectId: 'p1', provider: 'OPENAI', keyName: 'k', plainKey: 'sk-x' }, 'o1', 'actor@b.co')).resolves.toMatchObject({ id: 'k1' });
  });
});
