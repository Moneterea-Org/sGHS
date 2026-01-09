import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { AuditLogExportService } from './audit-log-export.service';
import type { ExportFormat } from './audit-log-export.service';
import { AuditLogsService } from './auditlogs.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import type { Response } from 'express';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@Controller('audit-logs')
@UseGuards(SessionAuthGuard, PermissionsGuard)
export class AuditLogsController {
  constructor(
    private readonly auditLogsService: AuditLogsService,
    private readonly exportService: AuditLogExportService,
  ) { }

  @Get(':staffId/export')
  @Permissions(PERMISSIONS.AUDIT_EXPORT)
  async exportAuditLogs(
    @Param('staffId') staffId: string,
    @Query('format') format: ExportFormat = 'excel',
    @Res() res: Response,
  ) {
    // Fetch audit logs
    const auditLogs = await this.auditLogsService.getAuditLogs(staffId);

    let buffer: Buffer;
    let contentType: string;
    let filename: string;

    // Generate export based on format
    switch (format) {
      case 'csv':
        buffer = this.exportService.exportToCSV(auditLogs);
        contentType = 'text/csv';
        filename = `audit-logs-${staffId}-${Date.now()}.csv`;
        break;

      case 'excel':
        buffer = await this.exportService.exportToExcel(auditLogs);
        contentType =
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        filename = `audit-logs-${staffId}-${Date.now()}.xlsx`;
        break;

      case 'pdf':
        buffer = await this.exportService.exportToPDF(auditLogs);
        contentType = 'application/pdf';
        filename = `audit-logs-${staffId}-${Date.now()}.pdf`;
        break;

      case 'json':
        buffer = this.exportService.exportToJSON(auditLogs);
        contentType = 'application/json';
        filename = `audit-logs-${staffId}-${Date.now()}.json`;
        break;

      default:
        return res.status(HttpStatus.BAD_REQUEST).send({
          message: 'Invalid export format. Use: csv, excel, pdf, or json',
        });
    }

    // Set response headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);

    return res.send(buffer);
  }
}
