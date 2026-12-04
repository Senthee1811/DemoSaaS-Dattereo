import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { EncryptionService } from '@/modules/encryption/encryption.service';
import { CreateMcpKeyDto } from './mcp-keys.dto';

/**
 * CRUD for MCP API keys — mirrors KeysService's gateway-key lifecycle (same secret format,
 * hashing, and audit pattern via EncryptionService; see docs/engineering/MCP_ARCHITECTURE.md).
 * No new cryptography, no new audit mechanism.
 */
@Injectable()
export class McpKeysService {
  private readonly logger = new Logger(McpKeysService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryptionService: EncryptionService,
  ) {}

  private writeAudit(data: { orgId: string; actor: string; action: string; metadata: unknown }) {
    try {
      this.prisma.auditLog
        .create({ data: { ...data, metadata: JSON.stringify(data.metadata) } })
        .catch((e: any) => this.logger.error(`AUDIT WRITE FAILED for ${data.action}: ${e?.message}`));
    } catch (e: any) {
      this.logger.error(`AUDIT WRITE FAILED for ${data.action}: ${e?.message}`);
    }
  }

  async list(orgId: string) {
    const keys = await this.prisma.mcpApiKey.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, keyPrefix: true, isActive: true, lastUsedAt: true, createdAt: true, revokedAt: true },
    });
    return { keys };
  }

  async create(dto: CreateMcpKeyDto, orgId: string, actor: string) {
    const { secret, keyPrefix, hashedSecret } = this.encryptionService.generateGatewaySecret('sg_mcp');
    const key = await this.prisma.mcpApiKey.create({
      data: { orgId, name: dto.name, keyPrefix, hashedSecret },
    });
    this.writeAudit({ orgId, actor, action: 'mcp.key.created', metadata: { keyId: key.id, name: dto.name } });
    // The secret is returned exactly once, here, at creation — never stored in plaintext, never
    // returned again by any other endpoint, same discipline as a gateway key's `secret` field.
    return { id: key.id, name: key.name, keyPrefix: key.keyPrefix, secret, createdAt: key.createdAt };
  }

  async revoke(id: string, orgId: string, actor: string) {
    const key = await this.prisma.mcpApiKey.findFirst({ where: { id, orgId } });
    if (!key) throw new NotFoundException('MCP key not found');
    await this.prisma.mcpApiKey.update({ where: { id }, data: { isActive: false, revokedAt: new Date() } });
    this.writeAudit({ orgId, actor, action: 'mcp.key.revoked', metadata: { keyId: id, name: key.name } });
    return { success: true };
  }
}
