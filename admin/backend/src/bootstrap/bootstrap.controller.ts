import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  Req,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { BootstrapService } from './bootstrap.service';
import { InitializeSystemDto } from './dto/bootstrap.dto';
import { Public } from '../sucurity-guards/guards/decorators/public.decorator';

@ApiTags('bootstrap')
@Controller('bootstrap')
export class BootstrapController {
  constructor(private readonly bootstrapService: BootstrapService) {}

  /**
   * Get system initialization status
   * GET /bootstrap/status
   */
  @Get('status')
  @Public()
  @ApiOperation({ summary: 'Get system initialization status' })
  @ApiResponse({
    status: 200,
    description: 'Initialization status retrieved successfully',
  })
  async getStatus() {
    return await this.bootstrapService.getInitializationStatus();
  }

  /**
   * Initialize the system by creating Super Admin role with permissions
   * and the first Super Administrator staff member
   * POST /bootstrap/start-system
   */
  @Post('start-system')
  @Public() // This endpoint should be public for initial setup
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Initialize the system (first-time setup only)' })
  @ApiResponse({
    status: 201,
    description: 'System initialized successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'System already initialized or invalid request',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid super password',
  })
  @ApiResponse({
    status: 403,
    description: 'Too many bootstrap attempts',
  })
  async startSystem(@Body() dto: InitializeSystemDto, @Req() request: Request) {
    const ipAddress =
      request.ip ||
      request.connection?.remoteAddress ||
      request.headers['x-forwarded-for']?.toString().split(',')[0] ||
      'UNKNOWN';

    return await this.bootstrapService.initiateBootstrap(
      dto.superPassword,
      ipAddress,
    );
  }
}
