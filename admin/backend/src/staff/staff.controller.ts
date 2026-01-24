import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
  Patch,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
  HttpCode,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { Request } from 'express';
import { StaffService } from './staff.service';
import {
  UpdateStaffDto,
  StaffResponseDto,
  ChangePasswordDto,
  ResetPasswordDto,
  StaffListItemDto,
  StaffDocumentDto,
  UploadStaffDocumentDto,
} from './dto/staff.dto';
import { DocumentsService } from 'src/documents/documents.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('staff')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class StaffController {
  constructor(
    private readonly staffService: StaffService,
    private readonly documentsService: DocumentsService,
  ) {}

  // Get all staff members // staff.read
  // GET /staff
  @Get()
  // @Permissions(PERMISSIONS.STAFF_READ)
  @ApiOperation({ summary: 'Get all staff members' })
  @ApiResponse({
    status: 200,
    description: 'List of all staff members',
    type: [StaffListItemDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async findAll(): Promise<StaffListItemDto[]> {
    return this.staffService.findAll();
  }

  // Update authenticated staff member's own profile // DEPENDS ON AUTH TOKEN
  // PATCH /staff/update-self
  @Patch('update-self')
  @ApiOperation({
    summary: "Update the authenticated user's own staff profile",
  })
  @ApiResponse({
    status: 200,
    description: 'Profile successfully updated',
    type: StaffResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfile(
    @Body() updateStaffDto: UpdateStaffDto,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffResponseDto> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User information not found in request');
    }
    return this.staffService.updateProfile(req.user.sub, updateStaffDto, req);
  }

  // Update staff member profile image // DEPENDS ON AUTH TOKEN
  // PATCH /staff/profile-image
  @Patch('profile-image')
  @UseInterceptors(FileInterceptor('profileImage'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: "Update the authenticated user's profile image" })
  @ApiResponse({
    status: 200,
    description: 'Profile image successfully updated',
    type: StaffResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfileImage(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffResponseDto> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User authentication required.');
    }
    const profileImageUrl =
      await this.documentsService.uploadImageDocument(file);

    return this.staffService.updateProfilePicture(
      req.user.sub,
      profileImageUrl,
      req,
    );
  }

  // Update staff member profile image by admin
  // PATCH /staff/:staffId/profile-image
  @Patch(':staffId/profile-image')
  @Permissions(PERMISSIONS.STAFF_UPDATE)
  @UseInterceptors(FileInterceptor('profileImage'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update staff profile image by staff ID' })
  @ApiResponse({
    status: 200,
    description: 'Profile image successfully updated',
    type: StaffResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async updateProfileImageByAdmin(
    @Param('staffId') staffId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffResponseDto> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User authentication required.');
    }

    const profileImageUrl =
      await this.documentsService.uploadImageDocument(file);

    return this.staffService.updateProfilePicture(
      staffId,
      profileImageUrl,
      req,
    );
  }

  // Change staff member password // DEPENDS ON AUTH TOKEN
  // PATCH /staff/password
  @Patch('password')
  @HttpCode(204)
  @ApiOperation({ summary: "Change the authenticated user's password" })
  @ApiResponse({ status: 204, description: 'Password successfully changed' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<void> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User authentication required.');
    }
    return await this.staffService.changePassword(
      req.user.sub,
      changePasswordDto,
      req,
    );
  }

  // Admin/Privileged user endpoint to reset another staff member's password // staff.password_reset
  // PATCH /staff/:staffId/password-reset
  @Patch(':staffId/password-reset')
  @Permissions(PERMISSIONS.STAFF_PASSWORD_RESET)
  @HttpCode(204)
  @ApiOperation({ summary: "Admin resets a specific staff member's password" })
  @ApiResponse({ status: 204, description: 'Password successfully reset' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async resetPassword(
    @Param('staffId') staffId: string,
    @Body() resetPasswordDto: ResetPasswordDto,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<void> {
    return await this.staffService.resetPassword(
      staffId,
      resetPasswordDto.newPassword,
      req,
    );
  }

  // Activate staff member by ID // staff.activate
  // PATCH /staff/:staffId/activate
  @Patch(':staffId/activate')
  @Permissions(PERMISSIONS.STAFF_ACTIVATE)
  @ApiOperation({ summary: 'Activate staff member by ID' })
  @ApiResponse({
    status: 200,
    description: 'Staff member successfully activated',
    type: StaffResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - staff already active',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async activateStaff(
    @Param('staffId') staffId: string,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffResponseDto> {
    const activatedBy = req.user?.sub;

    if (!activatedBy) {
      throw new BadRequestException('User authentication required.');
    }
    return this.staffService.activateStaff(staffId, activatedBy, req);
  }

  // Deactivate staff member by ID // staff.deactivate
  // PATCH /staff/:staffId/deactivate
  @Patch(':staffId/deactivate')
  @Permissions(PERMISSIONS.STAFF_DEACTIVATE)
  @HttpCode(204)
  @ApiOperation({ summary: 'Deactivate staff member by ID' })
  @ApiResponse({
    status: 204,
    description: 'Staff member successfully deactivated',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async deactivateStaff(
    @Param('staffId') staffId: string,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<void> {
    const deactivatedBy = req.user?.sub;

    if (!deactivatedBy) {
      throw new BadRequestException('User authentication required.');
    }
    return this.staffService.deactivateStaff(staffId, deactivatedBy, req);
  }

  // Admin/Privileged user endpoint to update another staff member's details // staff.update
  // PATCH /staff/:staffId
  @Patch(':staffId')
  @Permissions(PERMISSIONS.STAFF_UPDATE)
  @ApiOperation({ summary: "Admin updates another staff member's profile" })
  @ApiResponse({
    status: 200,
    description: 'Staff member successfully updated',
    type: StaffResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async adminUpdateStaff(
    @Param('staffId') staffId: string,
    @Body() updateStaffDto: UpdateStaffDto,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffResponseDto> {
    const updatedBy = req.user?.sub;

    if (!updatedBy) {
      throw new BadRequestException('User authentication required.');
    }
    return this.staffService.updateByAdmin(
      staffId,
      updateStaffDto,
      req,
      updatedBy,
    );
  }

  // Get single staff member by ID // staff.read_one
  // GET /staff/:staffId
  @Get(':staffId')
  @Permissions(PERMISSIONS.STAFF_READ_ONE)
  @ApiOperation({ summary: 'Get staff member by ID' })
  @ApiResponse({
    status: 200,
    description: 'Staff member details',
    type: StaffResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async findOne(@Param('staffId') staffId: string): Promise<StaffResponseDto> {
    return this.staffService.findOne(staffId);
  }

  // Get staff documents by ID // staff.read_one
  // GET /staff/:staffId/documents
  @Get(':staffId/documents')
  @Permissions(PERMISSIONS.STAFF_READ_ONE)
  @ApiOperation({ summary: 'Get staff documents by staff ID' })
  @ApiResponse({
    status: 200,
    description: 'Staff documents',
    type: [StaffDocumentDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async getDocuments(
    @Param('staffId') staffId: string,
  ): Promise<StaffDocumentDto[]> {
    return this.staffService.getDocuments(staffId);
  }

  // Upload staff documents by ID
  // POST /staff/:staffId/documents
  @Post(':staffId/documents')
  @Permissions(PERMISSIONS.STAFF_UPDATE)
  @UseInterceptors(FileInterceptor('document'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload staff document by staff ID' })
  @ApiResponse({
    status: 201,
    description: 'Staff document uploaded',
    type: StaffDocumentDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid file' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  async uploadDocument(
    @Param('staffId') staffId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadStaffDocumentDto,
    @Req() req: Request & { user?: { sub: string } },
  ): Promise<StaffDocumentDto> {
    if (!req.user || !req.user.sub) {
      throw new BadRequestException('User authentication required.');
    }

    return this.staffService.uploadDocument(staffId, file, dto);
  }
}
