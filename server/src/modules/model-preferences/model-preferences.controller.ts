import { Controller, Get, Put, Delete, Body, Query, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ModelPreferencesService } from './model-preferences.service';
import { SetModelPreferenceDto } from './model-preferences.dto';
import { CurrentUser, AuthenticatedUser } from '@/modules/auth/decorators/current-user.decorator';

@ApiTags('Model Preferences')
@ApiBearerAuth()
@Controller('api/v1/model-preferences')
export class ModelPreferencesController {
  constructor(private readonly service: ModelPreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'The effective saved model for a scope: project override if set, else the org default, else null' })
  async getEffective(@CurrentUser() user: AuthenticatedUser, @Query('projectId') projectId?: string) {
    return { preference: await this.service.getEffective(user.orgId, projectId) };
  }

  @Get('all')
  @ApiOperation({ summary: "List every saved preference (org-level and per-project) for the caller's organization" })
  async listAll(@CurrentUser() user: AuthenticatedUser) {
    return { preferences: await this.service.listAll(user.orgId) };
  }

  @Put()
  @ApiOperation({ summary: 'Save or replace the organization-level or a project-level default model' })
  async setPreference(@CurrentUser() user: AuthenticatedUser, @Body() body: SetModelPreferenceDto) {
    return { preference: await this.service.setPreference(user.orgId, body) };
  }

  @Delete()
  @ApiOperation({ summary: 'Remove a saved preference' })
  async deletePreference(@CurrentUser() user: AuthenticatedUser, @Query('id', ParseUUIDPipe) id: string) {
    return this.service.deletePreference(user.orgId, id);
  }
}
