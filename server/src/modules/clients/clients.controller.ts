import { Controller, Get, Post, Patch, Body, Param, Query, ParseUUIDPipe, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClientsService } from './clients.service';
import { CreateClientDto, UpdateClientDto, AssignClientDto } from './clients.dto';
import { CurrentUser, AuthenticatedUser } from '@/modules/auth/decorators/current-user.decorator';
import { Roles } from '@/modules/auth/decorators/roles.decorator';

function assertDate(name: string, value?: string) {
  if (value !== undefined && value !== '' && Number.isNaN(Date.parse(value))) {
    throw new BadRequestException(`${name} must be an ISO 8601 date`);
  }
}

@ApiTags('Agency Clients')
@ApiBearerAuth()
@Controller('api/v1/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @ApiOperation({ summary: "List the caller's organization clients with spend utilization" })
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.clientsService.listClients(user.orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single client and its assigned projects' })
  async get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.getClient(user.orgId, id);
  }

  @Get(':id/spend')
  @ApiOperation({ summary: "A client's spend report, aggregated from each request's captured attribution" })
  async spend(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    assertDate('from', from);
    assertDate('to', to);
    return this.clientsService.getClientSpend(user.orgId, id, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Create a new agency client' })
  async create(@Body() body: CreateClientDto, @CurrentUser() user: AuthenticatedUser) {
    return this.clientsService.createClient(body, user.orgId);
  }

  @Patch()
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Update client details, budget, or archive status' })
  async update(@Body() body: UpdateClientDto, @CurrentUser() user: AuthenticatedUser) {
    return this.clientsService.updateClient(body, user.orgId);
  }

  @Patch('assign-project')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Assign, reassign, or remove a project\'s client' })
  async assign(@Body() body: AssignClientDto, @CurrentUser() user: AuthenticatedUser) {
    return this.clientsService.assignProjectClient(body.projectId, body.clientId, user.orgId);
  }
}
