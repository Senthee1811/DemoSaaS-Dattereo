import { Controller, Post, Get, Delete, Req, Res, Optional, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { PrismaService } from '@/prisma/prisma.service';
import { EncryptionService } from '@/modules/encryption/encryption.service';
import { RedisService } from '@/modules/redis/redis.service';
import { OrganizationsService } from '@/modules/organizations/organizations.service';
import { ClientsService } from '@/modules/clients/clients.service';
import { AnalyticsService } from '@/modules/analytics/analytics.service';
import { AuditService } from '@/modules/audit/audit.service';
import { ForecastService } from '@/modules/insights/forecast.service';
import { BudgetService } from '@/modules/budget/budget.service';
import { MetricsService } from '@/modules/metrics/metrics.service';
import { Public } from '@/modules/auth/decorators/public.decorator';
import { buildMcpServer } from './mcp-tools';

const MCP_RPM_LIMIT = 300;

// See mcp-tools.ts for why this is a computed dynamic import rather than a static one.
let StreamableHTTPServerTransportCtor: any;
async function loadTransportCtor(): Promise<any> {
  if (!StreamableHTTPServerTransportCtor) {
    const specifier: string = '@modelcontextprotocol/sdk/server/streamableHttp.js';
    StreamableHTTPServerTransportCtor = (await import(specifier)).StreamableHTTPServerTransport;
  }
  return StreamableHTTPServerTransportCtor;
}

/**
 * The MCP endpoint itself. @Public() like GatewayController — it does its own authentication
 * (an MCP API key, not a dashboard JWT), exactly the same pattern the gateway already uses for
 * gateway keys. See docs/engineering/MCP_ARCHITECTURE.md for the full design rationale.
 */
@ApiTags('MCP Integration')
@Public()
@Controller('api/v1/mcp')
export class McpController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryptionService: EncryptionService,
    private readonly redisService: RedisService,
    private readonly organizations: OrganizationsService,
    private readonly clients: ClientsService,
    private readonly analytics: AnalyticsService,
    private readonly audit: AuditService,
    private readonly forecast: ForecastService,
    private readonly budget: BudgetService,
    // Optional so the controller stays constructible without the metrics module (tests), same
    // pattern GatewayService already uses.
    @Optional() private readonly metrics?: MetricsService,
  ) {}

  /** Resolves the trusted orgId from the Authorization header. Never trusts any other source. */
  private async authenticate(req: Request): Promise<{ orgId: string; keyId: string }> {
    const header = req.headers['authorization'];
    const raw = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!raw) {
      this.metrics?.inc('spendguard_mcp_requests_total', { outcome: 'missing_key' });
      throw new HttpException({ error: { message: 'Missing MCP API key. Provide "Authorization: Bearer sg_mcp_...".', type: 'authentication_error' } }, HttpStatus.UNAUTHORIZED);
    }
    const key = await this.prisma.mcpApiKey.findUnique({ where: { hashedSecret: this.encryptionService.hashToken(raw) } });
    if (!key || !key.isActive) {
      this.metrics?.inc('spendguard_mcp_requests_total', { outcome: 'invalid_key' });
      throw new HttpException({ error: { message: 'Invalid or revoked MCP API key.', type: 'authentication_error' } }, HttpStatus.UNAUTHORIZED);
    }

    const client = this.redisService.getClient();
    if (client) {
      const rateKey = `mcp:rpm:${key.id}:${Math.floor(Date.now() / 60000)}`;
      const count = await client.incr(rateKey);
      if (count === 1) await client.expire(rateKey, 120);
      if (count > MCP_RPM_LIMIT) {
        this.metrics?.inc('spendguard_mcp_requests_total', { outcome: 'rate_limited' });
        throw new HttpException({ error: { message: `MCP rate limit exceeded: ${MCP_RPM_LIMIT} requests per minute.`, type: 'rate_limit_exceeded' } }, HttpStatus.TOO_MANY_REQUESTS);
      }
    }

    this.prisma.mcpApiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
    this.metrics?.inc('spendguard_mcp_requests_total', { outcome: 'authenticated' });
    return { orgId: key.orgId, keyId: key.id };
  }

  private writeToolAudit(orgId: string, keyId: string, toolName: string) {
    this.metrics?.inc('spendguard_mcp_tool_calls_total', { tool: toolName });
    this.prisma.auditLog
      .create({ data: { orgId, actor: `mcp_key:${keyId}`, action: `mcp.tool.${toolName}`, metadata: null } })
      .catch(() => {});
  }

  private async handle(req: Request, res: Response) {
    let orgId: string, keyId: string;
    try {
      ({ orgId, keyId } = await this.authenticate(req));
    } catch (err: any) {
      if (err instanceof HttpException) {
        res.status(err.getStatus()).json(err.getResponse());
        return;
      }
      res.status(500).json({ error: { message: 'Internal error.', type: 'internal_error' } });
      return;
    }

    const server = await buildMcpServer(
      orgId,
      { prisma: this.prisma, organizations: this.organizations, clients: this.clients, analytics: this.analytics, audit: this.audit, forecast: this.forecast, budget: this.budget },
      (toolName) => this.writeToolAudit(orgId, keyId, toolName),
    );
    // Stateless: a fresh transport per request, no server-generated session id, no in-memory
    // session store — see docs/engineering/MCP_ARCHITECTURE.md for why.
    const StreamableHTTPServerTransport = await loadTransportCtor();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, (req as any).body);
  }

  @Post()
  @ApiOperation({ summary: 'MCP Streamable HTTP endpoint (JSON-RPC over HTTP) — read-only tools' })
  async post(@Req() req: Request, @Res() res: Response) {
    return this.handle(req, res);
  }

  @Get()
  @ApiOperation({ summary: 'MCP Streamable HTTP endpoint — not used in stateless mode, present for protocol compliance' })
  async get(@Req() req: Request, @Res() res: Response) {
    return this.handle(req, res);
  }

  @Delete()
  @ApiOperation({ summary: 'MCP session termination — a no-op in stateless mode' })
  async delete(@Req() req: Request, @Res() res: Response) {
    return this.handle(req, res);
  }
}
