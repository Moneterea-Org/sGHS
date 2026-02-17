import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Logger,
} from '@nestjs/common';
import { type Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { SessionAuthGuard } from 'src/sucurity-guards/guards/session-auth.guard';
import { PermissionsGuard } from 'src/sucurity-guards/guards/permissions.guard';
import { Permissions } from 'src/sucurity-guards/guards/decorators/permissions.decorator';
import { PERMISSIONS } from 'src/permissions/permission-registry';
import {
  ConfirmDepositDto,
  LedgerQueryDto,
  PendingTransactionsQueryDto,
  RejectDepositDto,
} from './dto/fiat-transactions.dto';
import { AdminFiatTransactionService } from './fiat-transactions.service';

@ApiTags('Admin - Fiat Transactions')
@Controller('fiat-transactions')
@UseGuards(SessionAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AdminFiatTransactionController {
  private readonly logger = new Logger(AdminFiatTransactionController.name);

  constructor(private readonly adminFiatService: AdminFiatTransactionService) {}

  // ==========================================
  // DEPOSIT MANAGEMENT
  // ==========================================

  @Get('deposits/pending')
  @Permissions(PERMISSIONS.READ_PENDING_DEPOSITS)
  @ApiOperation({ summary: '[ADMIN] Get all pending deposits' })
  @ApiResponse({ status: 200, description: 'Pending deposits retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number }) // For pagination of results
  @ApiQuery({ name: 'offset', required: false, type: Number }) // For pagination of results
  @ApiQuery({ name: 'userId', required: false, type: String }) // For filtering by user ID. eg. if the admin is looking up a specific user's deposits
  async getPendingDeposits(
    @Req() request: Request & { user: { sub: string } },
    @Query() query: PendingTransactionsQueryDto,
  ) {
    return this.adminFiatService.getPendingDeposits({
      limit: query.limit ? Number(query.limit) : undefined,
      offset: query.offset ? Number(query.offset) : undefined,
      userId: query.userId,
    });
  }

  @Post('deposit/:depositId/confirm')
  @Permissions(PERMISSIONS.CONFIRM_DEPOSIT)
  @ApiOperation({ summary: '[ADMIN] Confirm manual deposit' })
  @ApiResponse({
    status: 200,
    description: 'Deposit confirmed and balance credited',
  })
  @ApiResponse({ status: 404, description: 'Deposit not found' })
  @ApiResponse({ status: 400, description: 'Cannot confirm deposit' })
  @ApiParam({ name: 'depositId', description: 'Deposit transaction ID' })
  @ApiBody({ type: ConfirmDepositDto })
  async confirmManualDeposit(
    @Param('depositId') depositId: string,

    @Body() body: ConfirmDepositDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    this.logger.log(
      `Staff ${request.user.sub} confirming deposit ${depositId}`,
    );

    return this.adminFiatService.confirmManualDeposit(
      depositId,
      request.user.sub,
      {
        actualAmountReceived: body.actualAmountReceived,
        transactionDate: body.transactionDate
          ? new Date(body.transactionDate)
          : undefined,
        bankReference: body.bankReference,
        notes: body.notes,
      },
      request,
    );
  }

  @Post('deposit/:depositId/reject')
  @Permissions(PERMISSIONS.REJECT_DEPOSIT)
  @ApiOperation({ summary: '[ADMIN] Reject manual deposit' })
  @ApiResponse({ status: 200, description: 'Deposit rejected' })
  @ApiResponse({ status: 404, description: 'Deposit not found' })
  @ApiResponse({ status: 400, description: 'Cannot reject deposit' })
  @ApiParam({ name: 'depositId', description: 'Deposit transaction ID' })
  @ApiBody({ type: RejectDepositDto })
  async rejectManualDeposit(
    @Param('depositId') depositId: string,
    @Body() body: RejectDepositDto,
    @Req() request: Request & { user: { sub: string } },
  ) {
    this.logger.log(
      `Staff ${request.user.sub} rejecting deposit ${depositId}: ${body.description?.reason}`,
    );

    return this.adminFiatService.rejectManualDeposit(
      depositId,
      request.user.sub,
      {
        reason: body.description?.reason || '',
        notes: body.description?.notes,
      },
      request,
    );
  }

  @Get('deposits/completed')
  @Permissions(PERMISSIONS.READ_PENDING_DEPOSITS)
  @ApiOperation({ summary: '[ADMIN] Get all completed deposits' })
  @ApiResponse({ status: 200, description: 'Completed deposits retrieved' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'userId', required: false, type: String })
  async getCompletedDeposits(
    @Req() request: Request & { user: { sub: string } },
    @Query() query: PendingTransactionsQueryDto,
  ) {
    return this.adminFiatService.getCompletedDeposits({
      limit: query.limit ? Number(query.limit) : undefined,
      offset: query.offset ? Number(query.offset) : undefined,
      userId: query.userId,
    });
  }

  // ==========================================
  // USER BALANCE & HISTORY
  // ==========================================
  @Get('user/:userId/ledger')
  @Permissions(PERMISSIONS.READ_USER_LEDGER)
  @ApiOperation({
    summary: '[ADMIN] Get user ledger entries (complete transaction history)',
  })
  @ApiResponse({ status: 200, description: 'User ledger retrieved' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getUserLedger(
    @Param('userId') userId: string,
    @Req() request: Request & { user: { sub: string } },
    @Query() query: LedgerQueryDto,
  ) {
    this.logger.log(
      `Staff ${request.user.sub} requesting ledger for user ${userId}`,
    );

    return this.adminFiatService.getUserLedger(userId, {
      limit: query.limit ? Number(query.limit) : undefined,
      offset: query.offset ? Number(query.offset) : undefined,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
    });
  }

  // ==========================================
  // RECONCILIATION & VERIFICATION
  // ==========================================

  @Get('user/:userId/verify-balance')
  @Permissions(PERMISSIONS.VERIFY_BALANCE)
  @ApiOperation({
    summary: '[ADMIN] Verify user balance integrity (reconciliation)',
  })
  @ApiResponse({ status: 200, description: 'Balance verification complete' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  async verifyUserBalance(
    @Param('userId') userId: string,
    @Req() request: Request & { user: { sub: string } },
  ) {
    const staffId = request.user.sub;
    this.logger.log(`Staff ${staffId} verifying balance for user ${userId}`);

    return this.adminFiatService.verifyUserBalance(userId);
  }

  @Post('user/:userId/reconcile-all')
  @Permissions(PERMISSIONS.RECONCILE_BALANCES)
  @ApiOperation({ summary: '[ADMIN] Run reconciliation for all user balances' })
  @ApiResponse({ status: 200, description: 'Reconciliation complete' })
  reconcileAllBalances(@Req() request: Request & { user: { sub: string } }) {
    const staffId = request.user.sub;
    this.logger.log(`Staff ${staffId} running full balance reconciliation`);

    // This would be a separate method to reconcile all users
    // For now, just return a message
    return {
      message: 'Full reconciliation not yet implemented',
      suggestion: 'Use /verify-balance for individual users',
    };
  }

  // Note: Reversal endpoint would require additional implementation
  // When implementing, add REVERSE_LEDGER_ENTRY to permission-registry.ts first
  // @Post('ledger-entry/:ledgerEntryId/reverse')
  // @Permissions(PERMISSIONS.REVERSE_LEDGER_ENTRY) // TODO: Add this permission to registry
  // This should be very restricted and require approval workflow
}
