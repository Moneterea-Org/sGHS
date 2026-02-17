import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { Parser } from 'json2csv';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { AuditLogPayload } from 'src/@types/auditlogs/audit-log.type';

export type ExportFormat = 'csv' | 'excel' | 'json' | 'pdf';

@Injectable()
export class AuditLogExportService {
  /**
   * Export audit logs to CSV format
   */
  exportToCSV(auditLogs: AuditLogPayload[]) {
    const fields = [
      { label: 'ID', value: 'id' },
      { label: 'Timestamp', value: 'timestamp' },
      { label: 'User Name', value: 'userName' },
      { label: 'User Email', value: 'userEmail' },
      { label: 'Action', value: 'action' },
      { label: 'Description', value: 'description' },
      { label: 'Resource', value: 'resource' },
      { label: 'Resource ID', value: 'resourceId' },
      { label: 'Status', value: 'status' },
      { label: 'Severity', value: 'severity' },
      { label: 'IP Address', value: 'ipAddress' },
      { label: 'User Agent', value: 'userAgent' },
      { label: 'Location', value: 'location' },
    ];

    const parser = new Parser({ fields });
    const csv = parser.parse(auditLogs);

    return Buffer.from(csv, 'utf-8');
  }

  /**
   * Export audit logs to Excel format
   */
  async exportToExcel(auditLogs: AuditLogPayload[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Audit Logs', {
      properties: { tabColor: { argb: 'FF00FF00' } },
    });

    // Define columns with formatting
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 15 },
      { header: 'Timestamp', key: 'timestamp', width: 20 },
      { header: 'User Name', key: 'userName', width: 25 },
      { header: 'User Email', key: 'userEmail', width: 30 },
      { header: 'Action', key: 'action', width: 20 },
      { header: 'Description', key: 'description', width: 40 },
      { header: 'Resource', key: 'resource', width: 15 },
      { header: 'Resource ID', key: 'resourceId', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Severity', key: 'severity', width: 12 },
      { header: 'IP Address', key: 'ipAddress', width: 15 },
      { header: 'User Agent', key: 'userAgent', width: 35 },
      { header: 'Location', key: 'location', width: 20 },
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true, size: 12 };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    worksheet.getRow(1).alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };

    // Add data rows
    auditLogs.forEach((log) => {
      const row = worksheet.addRow({
        id: log.id,
        timestamp: new Date(log.timestamp),
        userName: log.userName,
        userEmail: log.userEmail,
        action: log.action,
        description: log.description,
        resource: log.resource || 'N/A',
        resourceId: log.resourceId || 'N/A',
        status: log.status,
        severity: log.severity,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent || 'N/A',
        location: log.location,
      });

      // Color code by severity
      const severityColor = this.getSeverityColor(log.severity);
      row.getCell('severity').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: severityColor },
      };

      // Color code by status
      if (log.status === 'failed') {
        row.getCell('status').font = {
          color: { argb: 'FFFF0000' },
          bold: true,
        };
      } else {
        row.getCell('status').font = { color: { argb: 'FF008000' } };
      }
    });

    // Add filters
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: 13 },
    };

    // Add summary sheet
    const summarySheet = workbook.addWorksheet('Summary');
    this.addSummaryData(summarySheet, auditLogs);

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  /**
   * Export audit logs to PDF format
   */
  async exportToPDF(auditLogs: AuditLogPayload[]): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([842, 595]); // A4 landscape
    const { height } = page.getSize();
    let yPosition = height - 50;

    // Title
    page.drawText('Audit Logs Report', {
      x: 50,
      y: yPosition,
      size: 20,
      font: boldFont,
      color: rgb(0, 0, 0),
    });

    yPosition -= 30;

    // Summary
    page.drawText(`Total Records: ${auditLogs.length}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: font,
    });

    yPosition -= 20;
    page.drawText(`Generated: ${new Date().toLocaleString()}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: font,
    });

    yPosition -= 40;

    // Table headers
    const headers = ['Timestamp', 'User', 'Action', 'Status', 'Severity'];
    const columnWidths = [120, 150, 200, 80, 80];
    let xPosition = 50;

    headers.forEach((header, index) => {
      page.drawText(header, {
        x: xPosition,
        y: yPosition,
        size: 10,
        font: boldFont,
      });
      xPosition += columnWidths[index];
    });

    yPosition -= 20;

    // Table rows
    for (const log of auditLogs) {
      if (yPosition < 50) {
        page = pdfDoc.addPage([842, 595]);
        yPosition = height - 50;
      }

      xPosition = 50;
      const rowData = [
        new Date(log.timestamp).toLocaleString(),
        log.userName.substring(0, 20),
        log.action?.substring(0, 30),
        log.status,
        log.severity,
      ];

      rowData.forEach((data, index) => {
        page.drawText(data ?? '', {
          x: xPosition,
          y: yPosition,
          size: 9,
          font: font,
        });
        xPosition += columnWidths[index];
      });

      yPosition -= 18;
    }

    return Buffer.from(await pdfDoc.save());
  }

  /**
   * Export audit logs to JSON format
   */
  exportToJSON(auditLogs: AuditLogPayload[]): Buffer {
    const exportData = {
      exportDate: new Date().toISOString(),
      totalRecords: auditLogs.length,
      summary: this.generateSummary(auditLogs),
      logs: auditLogs,
    };

    return Buffer.from(JSON.stringify(exportData, null, 2), 'utf-8');
  }

  /**
   * Helper: Get severity color for Excel
   */
  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'high':
        return 'FFFF6B6B'; // Red
      case 'medium':
        return 'FFFFD93D'; // Yellow
      case 'low':
        return 'FF6BCF7F'; // Green
      default:
        return 'FFFFFFFF'; // White
    }
  }

  /**
   * Helper: Add summary data to Excel
   */
  private addSummaryData(
    worksheet: ExcelJS.Worksheet,
    auditLogs: AuditLogPayload[],
  ): void {
    worksheet.getCell('A1').value = 'Audit Log Summary';
    worksheet.getCell('A1').font = { bold: true, size: 16 };

    const summary = this.generateSummary(auditLogs);

    let row = 3;
    worksheet.getCell(`A${row}`).value = 'Total Records:';
    worksheet.getCell(`B${row}`).value = summary.totalRecords;

    row++;
    worksheet.getCell(`A${row}`).value = 'Date Range:';
    worksheet.getCell(`B${row}`).value =
      `${summary.dateRange.start} to ${summary.dateRange.end}`;

    row += 2;
    worksheet.getCell(`A${row}`).value = 'By Status:';
    row++;
    Object.entries(summary.byStatus).forEach(([status, count]) => {
      worksheet.getCell(`A${row}`).value = `  ${status}:`;
      worksheet.getCell(`B${row}`).value = count;
      row++;
    });

    row++;
    worksheet.getCell(`A${row}`).value = 'By Severity:';
    row++;
    Object.entries(summary.bySeverity).forEach(([severity, count]) => {
      worksheet.getCell(`A${row}`).value = `  ${severity}:`;
      worksheet.getCell(`B${row}`).value = count;
      row++;
    });

    worksheet.getColumn('A').width = 20;
    worksheet.getColumn('B').width = 30;
  }

  /**
   * Helper: Generate summary statistics
   */
  private generateSummary(auditLogs: AuditLogPayload[]) {
    const timestamps = auditLogs.map((log) => new Date(log.timestamp));

    return {
      totalRecords: auditLogs.length,
      dateRange: {
        start:
          timestamps.length > 0
            ? new Date(
                Math.min(...timestamps.map((d) => d.getTime())),
              ).toISOString()
            : 'N/A',
        end:
          timestamps.length > 0
            ? new Date(
                Math.max(...timestamps.map((d) => d.getTime())),
              ).toISOString()
            : 'N/A',
      },
      byStatus: this.groupByField(auditLogs, 'status'),
      bySeverity: this.groupByField(auditLogs, 'severity'),
      byAction: this.groupByField(auditLogs, 'action'),
      topUsers: this.getTopUsers(auditLogs, 5),
    };
  }

  /**
   * Helper: Group logs by field
   */
  private groupByField(
    logs: AuditLogPayload[],
    field: keyof AuditLogPayload,
  ): Record<string, number> {
    return logs.reduce(
      (acc, log) => {
        const rawValue = log[field];
        const value =
          typeof rawValue === 'object' && rawValue !== null
            ? JSON.stringify(rawValue)
            : String(rawValue);
        acc[value] = (acc[value] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );
  }

  /**
   * Helper: Get top users by activity
   */
  private getTopUsers(logs: AuditLogPayload[], limit: number) {
    const userCounts = this.groupByField(logs, 'userName');
    return Object.entries(userCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .map(([user, count]) => ({ user, count }));
  }
}
