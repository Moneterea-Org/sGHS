import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Logger,
} from '@nestjs/common';
import { type Request } from 'express';
import { PaymentMethod } from '@prisma/client';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { PaymentAccountsService } from './payment-accounts.service';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { AuditLogsService } from 'src/auditlogs/auditlogs.service';
import { AuditAction } from 'src/auditlogs/constants/audit-actions';
import { AuditResource } from 'src/auditlogs/constants/audit-resources';
import { AuditStatus } from 'src/auditlogs/constants/audit-severity';
import {
  CreatePaymentAccountDto,
  UpdatePaymentAccountDto,
} from './dto/payment-account-dto';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { Throttle } from '@nestjs/throttler';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { AuditLogger } from 'src/sucurity-guards/helpers/audit-logger.helper';
import { PERMISSIONS } from 'src/permissions/permission-registry';

@ApiTags('Staff - Payment Accounts')
@Controller('payment-accounts')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@Throttle({ default: { limit: 50, ttl: 60000 } }) // 50 requests per minute
@ApiBearerAuth()
export class AdminPaymentAccountsController {
  private readonly logger = new Logger(AdminPaymentAccountsController.name);

  constructor(
    private readonly paymentAccountsService: PaymentAccountsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get()
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_READ)
  @ApiOperation({
    summary: '[ADMIN] Get all payment accounts (including inactive)',
  })
  @ApiResponse({ status: 200, description: 'Payment accounts retrieved' })
  @ApiQuery({ name: 'paymentMethod', required: false, enum: PaymentMethod })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  async getAllPaymentAccounts(
    @Req() request: Request & { user: { sub: string } },
    @Query('paymentMethod') paymentMethod?: PaymentMethod,
    @Query('includeInactive') includeInactive?: boolean,
  ) {
    this.logger.log(`Staff ${request.user.sub} requesting payment accounts`);
    return this.paymentAccountsService.getAllPaymentAccounts(
      paymentMethod,
      includeInactive,
    );
  }

  @Post()
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_CREATE)
  @ApiOperation({ summary: '[ADMIN] Create payment account' })
  @ApiResponse({ status: 201, description: 'Payment account created' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiBody({ type: CreatePaymentAccountDto })
  async createPaymentAccount(
    @Req() req: Request & { user?: { sub: string } },
    @Body() body: CreatePaymentAccountDto,
  ) {
    try {
      const account = await this.paymentAccountsService.createPaymentAccount(body);

      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(req);

      // Fire-and-forget audit log; swallow any errors to avoid affecting the API response
      this.auditLogsService.enqueueAuditLog({
        staffId: req.user?.sub,
        action: AuditAction.PAYMENT_ACCOUNT_CREATED,
        description: `Staff created payment account: ${body.provider} (${body.type})`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: account.id,
        metadata: {
          type: body.type,
          provider: body.provider,
          accountNumber: body.accountNumber,
        },
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      return account;
    } catch (error) {
      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(req);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        staffId: req.user?.sub,
        action: AuditAction.PAYMENT_ACCOUNT_CREATED,
        description: `Failed to create payment account: ${errorMessage}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        metadata: { error: errorMessage },
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }

  // Get supported banks
  // GET /payment-accounts/banks
  @Get('banks')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_READ)
  @ApiOperation({ summary: '[ADMIN] Get supported banks' })
  @ApiResponse({
    status: 200,
    description: 'Supported banks retrieved successfully',
  })
  async getSupportedBanks() {
    return this.paymentAccountsService.getSupportedBanks();
  }

  // Add supported banks
  // POST /payment-accounts/banks
  @Post('banks')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_ADD_BANK)
  @ApiOperation({ summary: '[ADMIN] Add supported banks' })
  @ApiResponse({
    status: 200,
    description: 'Supported banks added successfully',
  })
  @ApiBody({
    schema: {
      type: 'array',
      items: { type: 'string' },
      example: ['Access Bank', 'GCB Bank', 'Ecobank Ghana'],
    },
  })
  async addSupportedBanks(@Body() banks: string[]) {
    return this.paymentAccountsService.addSupportedBanks(banks);
  }

  @Get(':accountId')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_READ)
  @ApiOperation({ summary: '[ADMIN] Get single payment account' })
  @ApiResponse({ status: 200, description: 'Payment account retrieved' })
  @ApiParam({ name: 'accountId', description: 'Payment account ID' })
  async getPaymentAccount(
    @Req() request: Request & { user: { sub: string } },
    @Param('accountId') accountId: string,
  ) {
    this.logger.log(
      `Staff ${request.user.sub} requesting payment account ${accountId}`,
    );
    return this.paymentAccountsService.getPaymentAccount(accountId);
  }

  @Patch(':accountId')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_UPDATE)
  @ApiOperation({ summary: '[ADMIN] Update payment account' })
  @ApiResponse({ status: 200, description: 'Payment account updated' })
  @ApiResponse({ status: 404, description: 'Payment account not found' })
  @ApiParam({ name: 'staffId', description: 'Staff ID performing the action' })
  @ApiParam({ name: 'accountId', description: 'Payment account ID' })
  @ApiBody({ type: UpdatePaymentAccountDto })
  async updatePaymentAccount(
    @Param('accountId') accountId: string,
    @Body() body: UpdatePaymentAccountDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    try {
      const account = await this.paymentAccountsService.updatePaymentAccount(
        accountId,
        body,
      );

      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_UPDATED,
        description: `Staff updated payment account: ${accountId}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        metadata: {
          updates: { ...body },
        },
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      return account;
    } catch (error) {
      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_UPDATED,
        description: `Failed to update payment account: ${errorMessage}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        metadata: { error: errorMessage },
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }

  @Delete(':accountId')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_DELETE)
  @ApiOperation({ summary: '[ADMIN] Delete payment account' })
  @ApiResponse({ status: 200, description: 'Payment account deleted' })
  @ApiResponse({ status: 404, description: 'Payment account not found' })
  @ApiParam({ name: 'accountId', description: 'Payment account ID' })
  async deletePaymentAccount(
    @Param('accountId') accountId: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    try {
      await this.paymentAccountsService.deletePaymentAccount(accountId);

      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_DELETED,
        description: `Staff deleted payment account: ${accountId}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      return { message: 'Payment account deleted successfully' };
    } catch (error) {
      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_DELETED,
        description: `Failed to delete payment account: ${errorMessage}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        metadata: { error: errorMessage },
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }

  @Delete('banks/:value')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_DELETE)
  @ApiOperation({ summary: '[ADMIN] Delete a supported bank by value' })
  @ApiResponse({ status: 200, description: 'Supported bank deleted' })
  @ApiResponse({ status: 404, description: 'Supported bank not found' })
  async deleteSupportedBankByValue(
    @Param('value') value: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    try {
      const result = await this.paymentAccountsService.deleteSupportedBankByValue(value);
      return result;
    } catch (error) {
      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.auditLogsService.createAuditLog({
        staffId: request.user?.sub,
        action: AuditAction.PAYMENT_ACCOUNT_DELETED,
        description: `Failed to delete supported bank: ${errorMessage}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: value,
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });
      throw error;
    }
  }

  @Patch(':accountId/toggle')
  @Permissions(PERMISSIONS.PAYMENT_ACCOUNT_UPDATE)
  @ApiOperation({ summary: '[ADMIN] Toggle payment account active status' })
  @ApiResponse({ status: 200, description: 'Payment account status toggled' })
  @ApiParam({ name: 'accountId', description: 'Payment account ID' })
  async togglePaymentAccountStatus(
    @Param('accountId') accountId: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    try {
      const account =
        await this.paymentAccountsService.getPaymentAccount(accountId);

      const updated = await this.paymentAccountsService.updatePaymentAccount(
        accountId,
        { isActive: !account.isActive },
      );

      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_UPDATED,
        description: `Staff ${updated.isActive ? 'activated' : 'deactivated'} payment account: ${accountId}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        metadata: {
          previousStatus: account.isActive,
          newStatus: updated.isActive,
        },
        ipAddress,
        userAgent,
        status: AuditStatus.SUCCESS,
      });

      return updated;
    } catch (error) {
      const { ipAddress, userAgent } = AuditLogger.extractRequestInfo(request);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.auditLogsService.createAuditLog({
        staffId: request.user.sub,
        action: AuditAction.PAYMENT_ACCOUNT_UPDATED,
        description: `Failed to toggle payment account status: ${errorMessage}`,
        resource: AuditResource.PAYMENT_ACCOUNT,
        resourceId: accountId,
        metadata: { error: errorMessage },
        ipAddress,
        userAgent,
        status: AuditStatus.FAILED,
      });

      throw error;
    }
  }
}

// LIST ALL THE PERMISSIONS USED IN THIS CONTROLLER
// read_payment_accounts
// create_payment_account
// update_payment_account
// delete_payment_account

// LIST ALL THE ENDPOINTS IN THIS CONTROLLER
// GET /payment-accounts/staff/:staffId
// GET /payment-accounts/staff/:staffId/:accountId
// POST /payment-accounts/staff/:staffId
// PATCH /payment-accounts/staff/:staffId/:accountId
// DELETE /payment-accounts/staff/:staffId/:accountId
// PATCH /payment-accounts/staff/:staffId/:accountId/toggle
