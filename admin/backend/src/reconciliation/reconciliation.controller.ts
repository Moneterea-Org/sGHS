import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ReconciliationService } from './reconciliation.service';
import {
  ReconciliationStatsDto,
  GetReconciliationRunsQueryDto,
} from './dto/reconciliation.dto';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('Admin - Reconciliation')
@Controller('staff/reconciliation')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ReconciliationController {
  constructor(private readonly reconciliationService: ReconciliationService) {}

  @Get('runs')
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_READ)
  @ApiOperation({
    summary: 'Get reconciliation runs with filters and pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated reconciliation runs',
  })
  async getReconciliationRuns(@Query() query: GetReconciliationRunsQueryDto) {
    return this.reconciliationService.getReconciliationRuns({
      chainId: query.chainId,
      checkType: query.checkType,
      status: query.status,
      page: query.page ? Number(query.page) : 1,
      limit: query.limit ? Number(query.limit) : 20,
    });
  }

  @Get('stats')
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_READ)
  @ApiOperation({ summary: 'Get reconciliation statistics' })
  @ApiResponse({
    status: 200,
    description: 'Returns reconciliation statistics',
    type: ReconciliationStatsDto,
  })
  async getReconciliationStats() {
    return this.reconciliationService.getReconciliationStats();
  }

  @Get('trigger')
  @Permissions(PERMISSIONS.BLOCKCHAIN_SETTINGS_UPDATE)
  @ApiOperation({ summary: 'Manually trigger reconciliation run' })
  @ApiResponse({
    status: 200,
    description: 'Reconciliation triggered successfully',
  })
  async triggerReconciliation() {
    await this.reconciliationService.runReconciliation();
    return { message: 'Reconciliation triggered successfully' };
  }
}
