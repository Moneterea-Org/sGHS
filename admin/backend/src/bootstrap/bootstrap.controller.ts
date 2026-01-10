import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { BootstrapService } from './bootstrap.service';
import { InitializeSystemDto } from './dto/bootstrap.dto';
import { Public } from '../sucurity-guards/guards/decorators/public.decorator';

@Controller('bootstrap')
export class BootstrapController {
  constructor(private readonly bootstrapService: BootstrapService) { }

  /**
   * Initialize the system by creating Super Admin role with permissions
   * and the first Super Administrator staff member
   * POST /bootstrap/start-system
   */
  @Post('start-system')
  @HttpCode(201)
  @Public() // This endpoint should be public for initial setup
  async startSystem(@Body() dto: InitializeSystemDto) {
    return await this.bootstrapService.createSuperAdmin(dto.superPassword);
  }
}
