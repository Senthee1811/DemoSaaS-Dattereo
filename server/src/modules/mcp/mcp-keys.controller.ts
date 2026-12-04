import { Controller, Get, Post, Delete, Body, Query, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import { McpKeysService } from './mcp-keys.service';
import { CreateMcpKeyDto } from './mcp-keys.dto';
import { CurrentUser, AuthenticatedUser } from '@/modules/auth/decorators/current-user.decorator';
import { Roles } from '@/modules/auth/decorators/roles.decorator';

@ApiTags('MCP Integration')
@ApiBearerAuth()
@Controller('api/v1/mcp/keys')
export class McpKeysController {
  constructor(private readonly mcpKeysService: McpKeysService) {}

  @Get()
  @ApiOperation({ summary: "List the caller's organization MCP API keys (never the secret itself)" })
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.mcpKeysService.list(user.orgId);
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Generate a new MCP API key; the secret is returned exactly once' })
  async create(@Body() body: CreateMcpKeyDto, @CurrentUser() user: AuthenticatedUser) {
    return this.mcpKeysService.create(body, user.orgId, user.email);
  }

  @Delete()
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Revoke an MCP API key' })
  async revoke(@CurrentUser() user: AuthenticatedUser, @Query('id') id: string) {
    if (!id || !isUUID(id)) throw new BadRequestException('id must be a key UUID');
    return this.mcpKeysService.revoke(id, user.orgId, user.email);
  }
}
