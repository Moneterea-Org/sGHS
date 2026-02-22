import {
  Controller,
  Get,
  UseGuards,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import { DashboardService } from './dashboard.service';
import { DashboardDataDto } from './dto/dashboard.dto';

@ApiTags('Admin - Dashboard')
@Controller('dashboard')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @Permissions(PERMISSIONS.DASHBOARD_READ)
  @ApiOperation({
    summary: '[ADMIN] Get comprehensive platform dashboard data',
    description:
      'Returns all dashboard metrics including platform metrics, transaction volumes, reserve breakdown, recent transactions, compliance status, and platform insights. Optimized with parallel queries for fast response times.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard data retrieved successfully',
    type: DashboardDataDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing authentication token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions',
  })
  @ApiResponse({
    status: 503,
    description: 'Service Unavailable - Database connection error',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async getDashboardData(): Promise<DashboardDataDto> {
    this.logger.log('Fetching dashboard data');
    try {
      return await this.dashboardService.getDashboardData();
    } catch (error) {
      this.logger.error('Dashboard error:', error);
      // Handle database connection errors
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P1001'
      ) {
        this.logger.error(
          'Database connection error. Database may be paused or unreachable.',
        );
        throw new HttpException(
          {
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
            message:
              'Database is currently unavailable. Please try again in a moment.',
            error: 'Service Unavailable',
          },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }

      // Re-throw other errors
      throw error;
    }
  }
}
