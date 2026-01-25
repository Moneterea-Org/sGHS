import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

/**
 * Service to fix actualBalance discrepancies
 *
 * This fixes cases where actualBalance is negative or zero but netPlatformBalance is positive.
 * This happened because actualBalance wasn't being updated during minting (before the fix).
 *
 * The fix sets actualBalance = netPlatformBalance for affected records.
 */
@Injectable()
export class FixActualBalanceService {
  private readonly logger = new Logger(FixActualBalanceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Fix actualBalance for all users
   * Sets actualBalance = netPlatformBalance when actualBalance is invalid
   */
  async fixAllUsers(staffId: string) {
    this.logger.log('Starting actualBalance reconciliation for all users...');

    // Get all token balances
    const tokenBalances = await this.prisma.tokenBalance.findMany({
      include: {
        perChainBalances: true,
      },
    });

    const results: {
      userId: string;
      aggregateFixed: boolean;
      perChainFixed: number;
      aggregateBefore: number;
      aggregateAfter: number;
      error?: string;
    }[] = [];

    for (const tokenBalance of tokenBalances) {
      try {
        const result = await this.fixUserBalance(tokenBalance.userId, staffId);
        results.push(result);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        results.push({
          userId: tokenBalance.userId,
          aggregateFixed: false,
          perChainFixed: 0,
          aggregateBefore: tokenBalance.actualBalance.toNumber(),
          aggregateAfter: tokenBalance.actualBalance.toNumber(),
          error: errorMessage,
        });
        this.logger.error(
          `Failed to fix balance for user ${tokenBalance.userId}: ${errorMessage}`,
        );
      }
    }

    const fixedCount = results.filter((r) => r.aggregateFixed).length;
    const totalPerChainFixed = results.reduce(
      (sum, r) => sum + r.perChainFixed,
      0,
    );

    this.logger.log(
      `Reconciliation complete. Fixed ${fixedCount} of ${results.length} users. Fixed ${totalPerChainFixed} per-chain balances.`,
    );

    return {
      success: true,
      message: `Fixed ${fixedCount} of ${results.length} users`,
      totalUsers: results.length,
      usersFixed: fixedCount,
      perChainBalancesFixed: totalPerChainFixed,
      results,
    };
  }

  /**
   * Fix actualBalance for a single user
   */
  async fixUserBalance(userId: string, staffId: string) {
    // staffId is kept for future audit logging
    void staffId;
    const result = await this.prisma.$transaction(async (tx) => {
      // Fix aggregate TokenBalance
      const tokenBalance = await tx.tokenBalance.findUnique({
        where: { userId },
      });

      if (!tokenBalance) {
        return {
          userId,
          aggregateFixed: false,
          perChainFixed: 0,
          aggregateBefore: 0,
          aggregateAfter: 0,
          error: 'TokenBalance not found',
        };
      }

      const actualBalance = tokenBalance.actualBalance.toNumber();
      const netBalance = tokenBalance.netPlatformBalance.toNumber();
      const aggregateBefore = actualBalance;

      let aggregateFixed = false;

      // Fix if actualBalance is negative or zero but netBalance is positive
      if (actualBalance <= 0 && netBalance > 0) {
        await tx.tokenBalance.update({
          where: { userId },
          data: {
            actualBalance: netBalance,
            balanceVersion: { increment: 1 },
            lastTransactionAt: new Date(),
          },
        });
        aggregateFixed = true;
        this.logger.log(
          `Fixed aggregate balance for user ${userId}: ${actualBalance} → ${netBalance}`,
        );
      }

      // Fix per-chain balances
      const perChainBalances = await tx.tokenBalancePerChain.findMany({
        where: { userId },
      });

      let perChainFixed = 0;

      for (const perChain of perChainBalances) {
        const chainActual = perChain.actualBalance.toNumber();
        const chainNet = perChain.netPlatformBalance.toNumber();

        // Fix if actualBalance is negative or zero but netBalance is positive
        if (chainActual <= 0 && chainNet > 0) {
          await tx.tokenBalancePerChain.update({
            where: {
              userId_chainId: {
                userId,
                chainId: perChain.chainId,
              },
            },
            data: {
              actualBalance: chainNet,
              balanceVersion: { increment: 1 },
              lastTransactionAt: new Date(),
            },
          });
          perChainFixed++;
          this.logger.log(
            `Fixed per-chain balance for user ${userId} on chain ${perChain.chainId}: ${chainActual} → ${chainNet}`,
          );
        }
      }

      return {
        userId,
        aggregateFixed,
        perChainFixed,
        aggregateBefore,
        aggregateAfter: aggregateFixed ? netBalance : actualBalance,
      };
    });

    return result;
  }

  /**
   * Preview what would be fixed without making changes
   */
  async previewFix() {
    const tokenBalances = await this.prisma.tokenBalance.findMany({
      include: {
        perChainBalances: true,
      },
    });

    const discrepancies: {
      userId: string;
      aggregate: {
        actualBalance: number;
        netPlatformBalance: number;
        needsFix: boolean;
      };
      perChain: {
        chainId: string;
        actualBalance: number;
        netPlatformBalance: number;
        needsFix: boolean;
      }[];
    }[] = [];

    for (const tokenBalance of tokenBalances) {
      const actualBalance = tokenBalance.actualBalance.toNumber();
      const netBalance = tokenBalance.netPlatformBalance.toNumber();
      const aggregateNeedsFix = actualBalance <= 0 && netBalance > 0;

      const perChainIssues = tokenBalance.perChainBalances
        .map((pc) => ({
          chainId: pc.chainId,
          actualBalance: pc.actualBalance.toNumber(),
          netPlatformBalance: pc.netPlatformBalance.toNumber(),
          needsFix:
            pc.actualBalance.toNumber() <= 0 &&
            pc.netPlatformBalance.toNumber() > 0,
        }))
        .filter((pc) => pc.needsFix);

      if (aggregateNeedsFix || perChainIssues.length > 0) {
        discrepancies.push({
          userId: tokenBalance.userId,
          aggregate: {
            actualBalance,
            netPlatformBalance: netBalance,
            needsFix: aggregateNeedsFix,
          },
          perChain: perChainIssues,
        });
      }
    }

    return {
      totalUsers: tokenBalances.length,
      usersNeedingFix: discrepancies.length,
      discrepancies,
    };
  }
}
