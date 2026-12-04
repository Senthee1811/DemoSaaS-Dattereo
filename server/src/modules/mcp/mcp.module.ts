import { Module } from '@nestjs/common';
import { OrganizationsModule } from '@/modules/organizations/organizations.module';
import { ClientsModule } from '@/modules/clients/clients.module';
import { AnalyticsModule } from '@/modules/analytics/analytics.module';
import { AuditModule } from '@/modules/audit/audit.module';
import { InsightsModule } from '@/modules/insights/insights.module';
import { McpController } from './mcp.controller';
import { McpKeysController } from './mcp-keys.controller';
import { McpKeysService } from './mcp-keys.service';

@Module({
  imports: [OrganizationsModule, ClientsModule, AnalyticsModule, AuditModule, InsightsModule],
  controllers: [McpController, McpKeysController],
  providers: [McpKeysService],
})
export class McpModule {}
