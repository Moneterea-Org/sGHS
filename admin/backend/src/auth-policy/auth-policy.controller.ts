import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthPolicyService } from './auth-policy.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { UpdateSecurityPolicyDto } from './dto/update-security-policy.dto';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';

// map type to backend
const securityPolicyTypes: Record<string, string> = {
  super_admin: 'SUPER_ADMIN',
  normal_staff: 'NORMAL_STAFF',
};

@Controller('auth-policy')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class AuthPolicyController {
  constructor(private readonly authPolicyService: AuthPolicyService) {}

  @Get()
  @Permissions('auth-policy.read')
  async getAllSecurityPolicies() {
    return this.authPolicyService.getAllSecurityPolicies();
  }

  @Post('reset')
  @Permissions('auth-policy.reset')
  async resetDefaultPolicies(@CurrentStaffId() staffId: string) {
    return this.authPolicyService.resetDefaultPolicies(staffId);
  }

  @Get(':type')
  @Permissions('auth-policy.read')
  async getSecurityPolicyByType(@Param('type') type: string) {
    const mappedType = securityPolicyTypes[type] || type.toUpperCase();
    return this.authPolicyService.getSecurityPolicyByType(mappedType);
  }

  @Patch(':type')
  @Permissions('auth-policy.update')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateSecurityPolicy(
    @Param('type') type: string,
    @Body() updateData: UpdateSecurityPolicyDto,
  ) {
    const mappedType = securityPolicyTypes[type] || type.toUpperCase();
    return this.authPolicyService.updateSecurityPolicy(mappedType, updateData);
  }
}
