import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '@/modules/auth/decorators/current-user.decorator';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { NotificationsService } from './notifications.service';
import { MarkReadDto, RotateSecretDto } from './notifications.dto';

// create/update bodies stay plain interfaces: `config` is a genuinely polymorphic bag (Slack vs.
// webhook vs. email each shape it differently), so the service validates it explicitly per type —
// same reasoning as the gateway's chat-completion body. rotate/markRead have no such excuse: their
// shapes are fully known, so they use real `class-validator` DTOs (see notifications.dto.ts).
interface CreateChannelBody { type?: string; name?: string; eventTypes?: string[]; config?: Record<string, unknown> }
interface UpdateChannelBody { name?: string; enabled?: boolean; eventTypes?: string[] }

const int = (v: string | undefined, d: number, min: number, max: number) => {
  const n = v ? parseInt(v, 10) : d;
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : d;
};

/** Organization-level notification channels, delivery history and the in-app inbox. Everything is scoped to the caller's org. */
@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('api/v1/notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get('channels')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'List notification channels (destination details are never returned)' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.service.listChannels(user.orgId);
  }

  @Post('channels')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Create a Slack, signed-webhook or email channel' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateChannelBody) {
    return this.service.createChannel(user.orgId, user.id, body ?? {});
  }

  @Patch('channels/:id')
  @Roles('OWNER', 'ADMIN')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateChannelBody) {
    return this.service.updateChannel(user.orgId, id, body ?? {}, user.id);
  }

  @Delete('channels/:id')
  @Roles('OWNER', 'ADMIN')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteChannel(user.orgId, id, user.id);
  }

  @Post('channels/:id/rotate-secret')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Rotate the signing secret. The previous secret keeps verifying for a grace window unless immediate=true' })
  rotate(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: RotateSecretDto) {
    return this.service.rotateSecret(user.orgId, id, { immediate: body.immediate === true, graceHours: body.graceHours }, user.id);
  }

  @Post('channels/:id/test')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Send a clearly labelled test event to one channel' })
  test(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.sendTest(user.orgId, id, user.id);
  }

  @Get('audit')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Audit trail of channel changes (who created, tested, rotated, paused or removed what)' })
  audit(@CurrentUser() user: AuthenticatedUser, @Query('limit') limit?: string) {
    return this.service.channelAudit(user.orgId, int(limit, 100, 1, 200));
  }

  @Get('deliveries')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({ summary: 'Delivery history with status, attempts and the last error' })
  deliveries(@CurrentUser() user: AuthenticatedUser, @Query('channelId') channelId?: string, @Query('status') status?: string, @Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.service.deliveries(user.orgId, { channelId, status, limit: int(limit, 50, 1, 200), offset: int(offset, 0, 0, 100000) });
  }

  @Post('deliveries/:id/retry')
  @Roles('OWNER', 'ADMIN')
  retry(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.retryDelivery(user.orgId, id);
  }

  @Get('inbox')
  @ApiOperation({ summary: 'In-app notifications for the organization' })
  inbox(@CurrentUser() user: AuthenticatedUser, @Query('unread') unread?: string, @Query('limit') limit?: string, @Query('cursor') cursor?: string) {
    return this.service.inbox(user.orgId, unread === 'true', { limit: int(limit, 20, 1, 50), cursor });
  }

  @Get('inbox/unread-count')
  @ApiOperation({ summary: 'Unread in-app notification count for the header badge' })
  unreadCount(@CurrentUser() user: AuthenticatedUser) {
    return this.service.unreadCount(user.orgId);
  }

  @Post('inbox/read')
  markRead(@CurrentUser() user: AuthenticatedUser, @Body() body: MarkReadDto) {
    return this.service.markRead(user.orgId, body.ids);
  }
}
