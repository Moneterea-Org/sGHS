import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUserId } from 'src/common/decorators/current-user.decorator';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get consolidated dashboard summary' })
  @ApiResponse({
    status: 200,
    description: 'Dashboard summary retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getSummary(@CurrentUserId() userId: string) {
    return this.dashboardService.getSummary(userId);
  }
}
