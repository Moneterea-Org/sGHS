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
import { EmailTemplateType } from '@prisma/client';
import { MailService } from './mail.service';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { CurrentStaffId } from 'src/sucurity-guards/guards/decorators/current-staff.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import type { Request } from 'express';

@Controller('mail')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('templates')
  @Permissions(PERMISSIONS.EMAIL_TEMPLATE_CREATE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async createEmailTemplate(
    @Body()
    data: {
      title: string;
      subject: string;
      content: string;
      description?: string;
      isEnabled?: boolean;
      templateType?: string;
    },
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.createEmailTemplate(
      {
        ...data,
        templateType: data.templateType
          ? (data.templateType as EmailTemplateType)
          : undefined,
      },
      staffId,
      request,
    );
  }

  @Get('templates')
  @Permissions(PERMISSIONS.EMAIL_TEMPLATE_READ)
  async getAllEmailTemplates() {
    return this.mailService.getAllEmailTemplates();
  }

  @Get('templates/:id')
  @Permissions(PERMISSIONS.EMAIL_TEMPLATE_READ)
  async getEmailTemplateById(@Param('id') id: string) {
    return this.mailService.getEmailTemplateById(id);
  }

  @Patch('templates/:id')
  @Permissions(PERMISSIONS.EMAIL_TEMPLATE_UPDATE)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async updateEmailTemplate(
    @Param('id') id: string,
    @Body()
    data: {
      title?: string;
      subject?: string;
      content?: string;
      description?: string;
      isEnabled?: boolean;
      templateType?: string;
    },
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.updateEmailTemplate(id, staffId, request, {
      ...data,
      templateType: data.templateType
        ? (data.templateType as EmailTemplateType)
        : undefined,
    });
  }

  @Delete('templates/:id')
  @Permissions(PERMISSIONS.EMAIL_TEMPLATE_DELETE)
  async deleteEmailTemplate(
    @Param('id') id: string,
    @CurrentStaffId() staffId: string,
    @Req() request: Request,
  ) {
    return this.mailService.deleteEmailTemplate(id, staffId, request);
  }
}
