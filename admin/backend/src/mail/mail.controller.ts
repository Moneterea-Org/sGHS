import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UsePipes,
  ValidationPipe,
  Req,
} from '@nestjs/common';
import { MailService } from './mail.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import type { Request } from 'express';

@Controller('mail')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class MailController {
  constructor(private readonly mailService: MailService) {}

  // ============================================
  // EMAIL TEMPLATE ENDPOINTS
  // ============================================

  @Post('templates')
  @Permissions('email-template.create')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async createEmailTemplate(
    @Body()
    data: {
      title: string;
      subject: string;
      content: string;
      isEnabled?: boolean;
    },
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.createEmailTemplate(data, staffId, request);
  }

  @Get('templates')
  @Permissions('email-template.read')
  async getAllEmailTemplates() {
    return this.mailService.getAllEmailTemplates();
  }

  @Get('templates/:id')
  @Permissions('email-template.read')
  async getEmailTemplateById(@Param('id') id: string) {
    return this.mailService.getEmailTemplateById(id);
  }

  @Patch('templates/:id')
  @Permissions('email-template.update')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateEmailTemplate(
    @Param('id') id: string,
    @Body()
    data: {
      title?: string;
      subject?: string;
      content?: string;
      isEnabled?: boolean;
    },
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.updateEmailTemplate(id, staffId, request, data);
  }

  @Delete('templates/:id')
  @Permissions('email-template.delete')
  async deleteEmailTemplate(
    @Param('id') id: string,
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.deleteEmailTemplate(id, staffId, request);
  }
}
