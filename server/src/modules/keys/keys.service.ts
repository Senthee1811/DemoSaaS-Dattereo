import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { EncryptionService } from '@/modules/encryption/encryption.service';
import { RedisService } from '@/modules/redis/redis.service';
import { assertProjectInOrg } from '@/common/tenant';

const PROVIDERS = ['OPENAI', 'ANTHROPIC', 'GEMINI', 'GROQ'] as const;

export interface StoreProviderKeyDto {
  projectId: string;
  provider: 'OPENAI' | 'ANTHROPIC' | 'GEMINI' | 'GROQ';
  keyName: string;
  plainKey: string;
}

export interface GenerateGatewayKeyDto {
  projectId: string;
  keyName: string;
  environment?: 'live' | 'test';
  rateLimitRpm?: number;
  rateLimitTpm?: number;
  allowedProviders?: string[];
  allowedModels?: string[];
  budgetMonthly?: number;
  expiresAt?: string;
  application?: string;
  team?: string;
}

@Injectable()
export class KeysService {
  private readonly logger = new Logger(KeysService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryptionService: EncryptionService,
    private readonly redisService: RedisService,
  ) {}

  /** Fire-and-forget: a logging failure (or a test double missing `auditLog`) must never block the real action. */
  private writeAudit(data: { orgId: string; actor: string; action: string; metadata: unknown }) {
    try {
      this.prisma.auditLog
        .create({ data: { ...data, metadata: JSON.stringify(data.metadata) } })
        .catch((e: any) => this.logger.error(`AUDIT WRITE FAILED for ${data.action}: ${e?.message}`));
    } catch (e: any) {
      this.logger.error(`AUDIT WRITE FAILED for ${data.action}: ${e?.message}`);
    }
  }

  async listKeys(orgId: string, projectId?: string) {
    const whereClause: any = { project: { orgId } };
    if (projectId) whereClause.projectId = projectId;

    const providerKeys = await this.prisma.providerApiKey.findMany({
      where: whereClause,
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const gatewayKeys = await this.prisma.gatewayApiKey.findMany({
      where: whereClause,
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      providerKeys: providerKeys.map((pk) => ({
        id: pk.id,
        projectId: pk.projectId,
        projectName: pk.project?.name,
        provider: pk.provider,
        keyName: pk.keyName,
        keyPrefix: pk.keyPrefix,
        maskedPreview: pk.maskedPreview || `${pk.keyPrefix.slice(0, 3)}...${pk.keyPrefix.slice(-4)}`,
        isActive: pk.isActive,
        lastUsedAt: pk.lastUsedAt,
        createdAt: pk.createdAt,
      })),
      gatewayKeys: gatewayKeys.map((gk) => ({
        id: gk.id,
        projectId: gk.projectId,
        projectName: gk.project?.name,
        keyName: gk.keyName,
        keyPrefix: gk.keyPrefix,
        environment: gk.environment,
        allowedProviders: gk.allowedProviders ? JSON.parse(gk.allowedProviders) : null,
        allowedModels: gk.allowedModels ? JSON.parse(gk.allowedModels) : null,
        budgetMonthly: gk.budgetMonthly ? Number(gk.budgetMonthly) : null,
        application: gk.application,
        team: gk.team,
        expiresAt: gk.expiresAt,
        rateLimitRpm: gk.rateLimitRpm,
        rateLimitTpm: gk.rateLimitTpm,
        isActive: gk.isActive,
        lastUsedAt: gk.lastUsedAt,
        createdAt: gk.createdAt,
      })),
    };
  }

  async storeProviderKey(dto: StoreProviderKeyDto, orgId: string, actor: string) {
    if (!dto.plainKey || !dto.keyName || !dto.projectId) {
      throw new BadRequestException('Missing required key parameters (projectId, keyName, plainKey)');
    }
    if (!PROVIDERS.includes(dto.provider)) {
      throw new BadRequestException(`provider must be one of ${PROVIDERS.join(', ')}`);
    }
    await assertProjectInOrg(this.prisma, dto.projectId, orgId);

    const encryptedKey = this.encryptionService.encryptApiKey(dto.plainKey);
    const keyPrefix = dto.plainKey.slice(0, 7);
    const maskedPreview = this.encryptionService.maskApiKey(dto.plainKey);

    const key = await this.prisma.providerApiKey.create({
      data: {
        projectId: dto.projectId,
        provider: dto.provider,
        keyName: dto.keyName,
        keyPrefix,
        encryptedKey,
        maskedPreview,
        isActive: true,
      },
    });

    this.logger.log(`Stored encrypted provider key [${dto.provider}] for project ${dto.projectId} with preview: ${maskedPreview}`);
    this.writeAudit({ orgId, actor, action: 'key.provider.created', metadata: { keyId: key.id, provider: dto.provider, projectId: dto.projectId } });

    return {
      id: key.id,
      projectId: key.projectId,
      provider: key.provider,
      keyName: key.keyName,
      keyPrefix: key.keyPrefix,
      maskedPreview,
      createdAt: key.createdAt,
    };
  }

  async generateGatewayKey(dto: GenerateGatewayKeyDto, orgId: string, actor: string) {
    if (!dto.keyName || !dto.projectId) {
      throw new BadRequestException('Missing required key parameters (projectId, keyName)');
    }
    await assertProjectInOrg(this.prisma, dto.projectId, orgId);

    const prefix = dto.environment === 'test' ? 'sg_test' : 'sg_live';
    const { secret, keyPrefix, hashedSecret } = this.encryptionService.generateGatewaySecret(prefix);

    const key = await this.prisma.gatewayApiKey.create({
      data: {
        projectId: dto.projectId,
        keyName: dto.keyName,
        keyPrefix,
        hashedSecret,
        environment: dto.environment || 'live',
        allowedProviders: dto.allowedProviders ? JSON.stringify(dto.allowedProviders) : null,
        allowedModels: dto.allowedModels ? JSON.stringify(dto.allowedModels) : null,
        budgetMonthly: dto.budgetMonthly ? dto.budgetMonthly : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        application: dto.application ? dto.application.trim().toLowerCase() : null,
        team: dto.team ? dto.team.trim().toLowerCase() : null,
        rateLimitRpm: dto.rateLimitRpm || 1200,
        rateLimitTpm: dto.rateLimitTpm || 100000,
        isActive: true,
      },
    });

    this.logger.log(`Generated SpendGuard virtual key [${key.environment}] ${keyPrefix}... for project ${dto.projectId}`);
    this.writeAudit({ orgId, actor, action: 'key.gateway.created', metadata: { keyId: key.id, environment: key.environment, projectId: dto.projectId } });

    return {
      id: key.id,
      projectId: key.projectId,
      keyName: key.keyName,
      keyPrefix: key.keyPrefix,
      environment: key.environment,
      secret, // Returned ONLY once upon creation per PRD
      createdAt: key.createdAt,
    };
  }

  async revokeKey(id: string, type: 'PROVIDER' | 'GATEWAY', orgId: string, actor: string) {
    if (!id) throw new BadRequestException('Key id is required');

    if (type === 'PROVIDER') {
      const key = await this.prisma.providerApiKey.findFirst({ where: { id, project: { orgId } } });
      if (!key) throw new NotFoundException('Key not found');
      await this.prisma.providerApiKey.delete({ where: { id } });
      this.writeAudit({ orgId, actor, action: 'key.provider.revoked', metadata: { keyId: id, provider: key.provider, projectId: key.projectId } });
    } else {
      const key = await this.prisma.gatewayApiKey.findFirst({ where: { id, project: { orgId } } });
      if (!key) throw new NotFoundException('Key not found');
      {
        // Invalidate Redis cache if available
        if (this.redisService.isConnected) {
          try {
            await this.redisService.getClient()?.del(`gw:key:${key.hashedSecret}`);
          } catch (e: any) {
            this.logger.warn(`Failed to invalidate key cache: ${e.message}`);
          }
        }
        await this.prisma.gatewayApiKey.delete({ where: { id } });
        this.writeAudit({ orgId, actor, action: 'key.gateway.revoked', metadata: { keyId: id, projectId: key.projectId } });
      }
    }
    return { success: true };
  }

  /**
   * Test live upstream connection with provider credentials before storing
   */
  async testProviderConnection(provider: 'OPENAI' | 'ANTHROPIC' | 'GEMINI' | 'GROQ', plainKey: string) {
    if (!plainKey) {
      throw new BadRequestException('API key is required for testing connection');
    }

    try {
      if (provider === 'OPENAI') {
        const resp = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${plainKey}` },
        });
        if (resp.ok) {
          const data = await resp.json();
          return { valid: true, message: 'OpenAI connection verified successfully.', modelsCount: data.data?.length || 0 };
        }
        const err = await resp.text();
        return { valid: false, message: `OpenAI rejected key (HTTP ${resp.status}): ${err}` };
      }

      if (provider === 'ANTHROPIC') {
        // Models-list call: validates the key without spending tokens or depending on
        // any specific model still being served (the old probe used a retired model).
        const resp = await fetch('https://api.anthropic.com/v1/models?limit=1', {
          headers: { 'x-api-key': plainKey, 'anthropic-version': '2023-06-01' },
        });
        if (resp.ok) {
          return { valid: true, message: 'Anthropic Claude connection verified successfully.' };
        }
        const err = await resp.text();
        return { valid: false, message: `Anthropic rejected key (HTTP ${resp.status}): ${err}` };
      }

      if (provider === 'GEMINI') {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${plainKey}`);
        if (resp.ok) {
          const data = await resp.json();
          return { valid: true, message: 'Google Gemini connection verified successfully.', modelsCount: data.models?.length || 0 };
        }
        const err = await resp.text();
        return { valid: false, message: `Gemini rejected key (HTTP ${resp.status}): ${err}` };
      }

      if (provider === 'GROQ') {
        // Models-list call: validates the key without spending tokens
        const base = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
        const resp = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${plainKey}` } });
        if (resp.ok) {
          const data = await resp.json();
          return { valid: true, message: 'Groq connection verified successfully.', modelsCount: data.data?.length || 0 };
        }
        const err = await resp.text();
        return { valid: false, message: `Groq rejected key (HTTP ${resp.status}): ${err}` };
      }

      return { valid: false, message: `Unsupported provider: ${provider}` };
    } catch (err: any) {
      return { valid: false, message: `Network error verifying provider: ${err.message}` };
    }
  }
}
