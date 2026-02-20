# Burn Wallet Logic Analysis & Best Practices

## Executive Summary

This document provides a comprehensive analysis of the current burn wallet implementation, identifies potential issues, and recommends best practices and improvements for production readiness.

---

## Current Implementation Overview

### Architecture

1. **Database Schema** (`BurnWallet` model):
   - One burn wallet per chain (enforced)
   - Encrypted private keys (AES-256-GCM)
   - Tracks `totalReceived` and `totalBurned`
   - Active/inactive status management

2. **Service Layer**:
   - `TokenBurnService`: Manages burn wallet lifecycle, encryption, and on-chain burns
   - `BurnWalletReadService`: Read-only access for client applications
   - `RedeemService`: Monitors incoming transfers and processes redemptions

3. **Monitoring**:
   - Event listeners for `Transfer` events TO burn wallet addresses
   - Real-time detection of incoming sGHS tokens

4. **Burn Process**:
   - Manual burn execution via admin approval
   - Uses contract's `burn()` function (not transfer to zero address)
   - Updates `totalBurned` after successful burn

---

## Critical Issues & Risks

### 🔴 **HIGH PRIORITY**

#### 1. **Single Point of Failure**
- **Issue**: Only one burn wallet per chain allowed
- **Risk**: If wallet is compromised or needs rotation, service disruption
- **Impact**: High - Could halt all redemptions for a chain

#### 2. **No Pending Balance Tracking**
- **Issue**: No field to track `pendingBalance = totalReceived - totalBurned`
- **Risk**: Cannot easily identify unburned tokens
- **Impact**: Medium - Operational visibility issue

#### 3. **Missing Database Indexes**
- **Issue**: No composite index on `(chainId, isActive)`
- **Risk**: Slow queries when fetching active burn wallets
- **Impact**: Medium - Performance degradation at scale

#### 4. **Event Listener Reliability**
- **Issue**: Event listeners may miss events if service restarts
- **Risk**: Lost redemption transactions
- **Impact**: High - Financial loss

#### 5. **No Gas Balance Monitoring**
- **Issue**: Burn wallet needs native token (ETH, MATIC, etc.) for gas
- **Risk**: Burns fail if gas balance is insufficient
- **Impact**: High - Service disruption

#### 6. **Hardcoded Burn Confirmation**
- **Issue**: `burnTx.wait()` with no confirmation count parameter
- **Risk**: May proceed before sufficient confirmations
- **Impact**: Medium - Reorg risk

#### 7. **No Reconciliation**
- **Issue**: No periodic reconciliation between `totalReceived` and on-chain balance
- **Risk**: Data drift over time
- **Impact**: Medium - Accounting accuracy

### 🟡 **MEDIUM PRIORITY**

#### 8. **No Automatic Burn Scheduling**
- **Issue**: Burns are manual, tokens accumulate
- **Risk**: Large unburned balances increase risk
- **Impact**: Medium - Operational efficiency

#### 9. **No Burn Batching**
- **Issue**: Each redemption burns individually
- **Risk**: Higher gas costs
- **Impact**: Low - Cost optimization

#### 10. **No Retry Logic**
- **Issue**: Failed burns are not automatically retried
- **Risk**: Manual intervention required
- **Impact**: Medium - Operational overhead

#### 11. **No Burn Wallet Rotation Strategy**
- **Issue**: No mechanism to rotate wallets periodically
- **Risk**: Long-lived keys increase compromise risk
-  **Impact**: Medium - Security best practice

#### 12. **Missing Audit Trail for Burns**
- **Issue**: Burn operations not fully audited
- **Risk**: Compliance and forensic issues
- **Impact**: Medium - Regulatory compliance

---

## Best Practices & Recommendations

### 1. **Database Schema Enhancements**

```prisma
model BurnWallet {
  id        String @id @default(uuid())
  chainId   String
  chainName String
  address   String @unique

  // Encrypted private key
  encryptedPrivateKey String
  keyVersion          Int    @default(1)

  isActive Boolean @default(true)
  isDefault Boolean @default(false) // Primary wallet for chain
  purpose  String

  // Tracking
  totalReceived Decimal   @default(0) @db.Decimal(30, 2)
  totalBurned   Decimal   @default(0) @db.Decimal(30, 2)
  pendingBalance Decimal  @default(0) @db.Decimal(30, 2) // NEW: Calculated field
  lastReconciledAt DateTime? // NEW: Last balance reconciliation
  lastReconciledBalance Decimal? @db.Decimal(30, 2) // NEW: Last reconciled on-chain balance
  
  // Gas management
  minGasBalance Decimal? @db.Decimal(18, 8) // NEW: Minimum gas threshold
  lastGasCheckAt DateTime? // NEW: Last gas balance check
  
  // Rotation
  rotationDate DateTime? // NEW: When to rotate this wallet
  replacedById String? // NEW: ID of replacement wallet
  
  lastUsedAt    DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([address])
  @@index([chainId, isActive]) // NEW: Composite index
  @@index([chainId, isDefault]) // NEW: For finding default wallet
  @@map("burn_wallets")
}
```

**Benefits**:
- Support multiple wallets per chain
- Track pending balances
- Enable wallet rotation
- Improve query performance

---

### 2. **Multiple Burn Wallets Per Chain**

**Recommendation**: Allow multiple active burn wallets per chain with a default wallet.

**Implementation**:
```typescript
// In TokenBurnService
async getBurnWalletAddress(chainId: string): Promise<string | null> {
  // Get default wallet first, fallback to any active
  const burnWallet = await this.prisma.burnWallet.findFirst({
    where: {
      chainId,
      isActive: true,
      isDefault: true, // Prefer default
    },
    select: { address: true },
  }) || await this.prisma.burnWallet.findFirst({
    where: {
      chainId,
      isActive: true,
    },
    select: { address: true },
  });

  return burnWallet?.address || null;
}
```

**Benefits**:
- Redundancy and failover
- Gradual wallet rotation
- Load distribution

---

### 3. **Pending Balance Calculation**

**Recommendation**: Add computed field and periodic reconciliation.

**Implementation**:
```typescript
// In TokenBurnService
async getBurnWalletStats(chainId: string) {
  const wallet = await this.prisma.burnWallet.findFirst({
    where: { chainId, isActive: true },
  });
  
  if (!wallet) return null;
  
  // Get on-chain balance
  const onChainBalance = await this.getBurnWalletBalance(chainId);
  
  // Calculate pending
  const pendingBalance = wallet.totalReceived.toNumber() - wallet.totalBurned.toNumber();
  
  // Reconciliation check
  const discrepancy = onChainBalance.balance - pendingBalance;
  
  return {
    ...wallet,
    pendingBalance,
    onChainBalance: onChainBalance.balance,
    discrepancy,
    needsReconciliation: Math.abs(discrepancy) > 0.01, // Threshold
  };
}
```

---

### 4. **Event Listener Reliability**

**Recommendation**: Implement event replay and historical scanning.

**Implementation**:
```typescript
// In RedeemService
private async startMonitoringForChain(chainId: string): Promise<void> {
  const burnWalletAddress = await this.tokenBurnService.getBurnWalletAddress(chainId);
  if (!burnWalletAddress) return;

  // 1. Scan historical events (catch up on missed events)
  await this.scanHistoricalEvents(chainId, burnWalletAddress);
  
  // 2. Start real-time monitoring
  await this.monitorBurnWallet(chainId, burnWalletAddress);
}

private async scanHistoricalEvents(chainId: string, address: string) {
  const contract = this.tokenBurnService.getSGHSContract(chainId);
  if (!contract) return;

  // Get last processed block from database
  const lastProcessed = await this.getLastProcessedBlock(chainId);
  const fromBlock = lastProcessed || 0; // Or deployment block
  const toBlock = await contract.provider.getBlockNumber();

  // Query past events
  const filter = contract.filters.Transfer(null, address);
  const events = await contract.queryFilter(filter, fromBlock, toBlock);

  // Process each event
  for (const event of events) {
    await this.handleIncomingSGHS({
      chainId,
      from: event.args[0],
      to: event.args[1],
      value: event.args[2].toString(),
      txHash: event.transactionHash,
      blockNumber: event.blockNumber,
    });
  }

  // Update last processed block
  await this.updateLastProcessedBlock(chainId, toBlock);
}
```

---

### 5. **Gas Balance Monitoring**

**Recommendation**: Monitor and alert on low gas balances.

**Implementation**:
```typescript
// In TokenBurnService
async checkGasBalance(chainId: string): Promise<{
  balance: string;
  sufficient: boolean;
  needsTopUp: boolean;
}> {
  const wallet = this.burnWallets.get(chainId);
  if (!wallet) {
    throw new NotFoundException(`Burn wallet not found for chain ${chainId}`);
  }

  const provider = this.providers.get(chainId);
  const balance = await provider.getBalance(wallet.address);
  const balanceEth = ethers.formatEther(balance);
  
  // Get minimum threshold from database or config
  const burnWallet = await this.prisma.burnWallet.findFirst({
    where: { chainId, isActive: true },
  });
  
  const minGas = burnWallet?.minGasBalance?.toNumber() || 0.1; // Default 0.1 ETH
  const sufficient = parseFloat(balanceEth) >= minGas;
  
  // Update last check
  await this.prisma.burnWallet.updateMany({
    where: { chainId, isActive: true },
    data: { lastGasCheckAt: new Date() },
  });

  return {
    balance: balanceEth,
    sufficient,
    needsTopUp: !sufficient,
  };
}

// Scheduled job (cron)
@Cron('0 */6 * * *') // Every 6 hours
async checkAllBurnWalletGasBalances() {
  const chains = this.chainConfigService.getActiveChains();
  
  for (const chain of chains) {
    try {
      const check = await this.checkGasBalance(chain.chainId);
      if (!check.sufficient) {
        this.logger.warn(
          `⚠️ Low gas balance on ${chain.name}: ${check.balance} ETH`
        );
        // Emit alert event
        this.eventEmitter.emit('burn-wallet.low-gas', {
          chainId: chain.chainId,
          balance: check.balance,
        });
      }
    } catch (error) {
      this.logger.error(`Failed to check gas for ${chain.name}:`, error);
    }
  }
}
```

---

### 6. **Burn Confirmation Count**

**Recommendation**: Use configurable confirmation count.

**Implementation**:
```typescript
// In TokenBurnService
async burnTokens(
  chainId: string,
  amount: number,
  confirmations: number = 3, // Configurable
): Promise<BurnResult> {
  // ... existing code ...
  
  const receipt = await burnTx.wait(confirmations); // Use parameter
  
  // ... rest of code ...
}
```

---

### 7. **Automatic Burn Scheduling**

**Recommendation**: Implement scheduled burns for accumulated tokens.

**Implementation**:
```typescript
// In TokenBurnService
@Cron('0 */4 * * *') // Every 4 hours
async scheduledBurn() {
  const chains = this.chainConfigService.getActiveChains();
  
  for (const chain of chains) {
    try {
      const stats = await this.getBurnWalletStats(chain.chainId);
      if (!stats || !stats.needsReconciliation) continue;
      
      const pendingBalance = stats.pendingBalance;
      
      // Burn if pending > threshold (e.g., 1000 sGHS)
      const burnThreshold = 1000;
      if (pendingBalance >= burnThreshold) {
        this.logger.log(
          `Scheduled burn: ${pendingBalance} sGHS on ${chain.name}`
        );
        
        await this.burnTokens(chain.chainId, pendingBalance);
      }
    } catch (error) {
      this.logger.error(`Scheduled burn failed for ${chain.name}:`, error);
    }
  }
}
```

---

### 8. **Burn Batching**

**Recommendation**: Batch multiple redemptions into single burn transaction.

**Implementation**:
```typescript
// In RedeemService
async batchBurnPendingRedemptions(chainId: string) {
  // Get all PENDING redemptions for this chain
  const redemptions = await this.prisma.redeemTransaction.findMany({
    where: {
      chainId,
      status: 'PENDING',
    },
    orderBy: { receivedAt: 'asc' },
  });

  if (redemptions.length === 0) return;

  // Calculate total amount
  const totalAmount = redemptions.reduce(
    (sum, r) => sum + r.cryptoAmount.toNumber(),
    0
  );

  // Burn total amount
  const burnResult = await this.tokenBurnService.burnTokens(
    chainId,
    totalAmount
  );

  // Update all redemptions
  await this.prisma.redeemTransaction.updateMany({
    where: {
      id: { in: redemptions.map(r => r.id) },
    },
    data: {
      status: 'BURNED',
      burnTxHash: burnResult.transactionHash,
      burnBlockNumber: burnResult.blockNumber,
      burnedAt: new Date(),
    },
  });
}
```

---

### 9. **Retry Logic for Failed Burns**

**Recommendation**: Implement exponential backoff retry.

**Implementation**:
```typescript
// In TokenBurnService
async burnTokensWithRetry(
  chainId: string,
  amount: number,
  maxRetries: number = 3,
): Promise<BurnResult> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await this.burnTokens(chainId, amount);
    } catch (error) {
      lastError = error as Error;
      this.logger.warn(
        `Burn attempt ${attempt}/${maxRetries} failed: ${lastError.message}`
      );
      
      if (attempt < maxRetries) {
        // Exponential backoff: 2^attempt seconds
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw new BadRequestException(
    `Burn failed after ${maxRetries} attempts: ${lastError?.message}`
  );
}
```

---

### 10. **Wallet Rotation Strategy**

**Recommendation**: Support gradual wallet rotation.

**Implementation**:
```typescript
// In TokenBurnService
async rotateBurnWallet(
  chainId: string,
  newWalletData: { address: string; privateKey: string },
  staffId: string,
  request: Request,
) {
  // 1. Add new wallet (non-default)
  const newWallet = await this.addBurnWallet(
    { ...newWalletData, chainId },
    staffId,
    request
  );

  // 2. Wait for pending balance to clear on old wallet
  const oldWallet = await this.prisma.burnWallet.findFirst({
    where: { chainId, isDefault: true, isActive: true },
  });

  if (oldWallet) {
    // Set rotation date (e.g., 30 days from now)
    await this.prisma.burnWallet.update({
      where: { id: oldWallet.id },
      data: {
        rotationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // 3. Make new wallet default
  await this.prisma.burnWallet.updateMany({
    where: { chainId, isActive: true },
    data: { isDefault: false },
  });

  await this.prisma.burnWallet.update({
    where: { id: newWallet.wallet.id },
    data: { isDefault: true },
  });

  // 4. Deactivate old wallet after rotation period
  // (handled by scheduled job)
}
```

---

### 11. **Enhanced Audit Logging**

**Recommendation**: Log all burn operations with full context.

**Implementation**:
```typescript
// In TokenBurnService.burnTokens
// After successful burn:
await this.auditLogsService.createAuditLog({
  staffId: 'SYSTEM', // Or actual staff ID if manual
  action: AuditAction.BURN_EXECUTED,
  description: `Burned ${amount} sGHS on ${chainId}`,
  resource: AuditResource.BURN_WALLET,
  resourceId: burnWallet.id,
  status: AuditStatus.SUCCESS,
  ipAddress: '',
  userAgent: '',
  severity: AuditSeverity.HIGH,
  metadata: {
    chainId,
    amount,
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed.toString(),
    gasFee: gasFee.toString(),
    pendingBalanceBefore: pendingBalanceBefore,
    pendingBalanceAfter: pendingBalanceAfter - amount,
  },
});
```

---

## Implementation Priority

### Phase 1 (Critical - Immediate)
1. ✅ Add `pendingBalance` calculation
2. ✅ Add composite database indexes
3. ✅ Implement event replay/historical scanning
4. ✅ Add gas balance monitoring
5. ✅ Use configurable confirmation count

### Phase 2 (High Priority - Next Sprint)
6. ✅ Support multiple burn wallets per chain
7. ✅ Implement automatic burn scheduling
8. ✅ Add retry logic for failed burns
9. ✅ Implement reconciliation checks

### Phase 3 (Medium Priority - Future)
10. ✅ Burn batching
11. ✅ Wallet rotation strategy
12. ✅ Enhanced audit logging
13. ✅ Admin dashboard for burn wallet management

---

## Monitoring & Alerts

### Key Metrics to Monitor

1. **Pending Balance**: `totalReceived - totalBurned` per chain
2. **Gas Balance**: Native token balance per burn wallet
3. **Burn Success Rate**: Percentage of successful burns
4. **Time to Burn**: Average time from receipt to burn
5. **Reconciliation Discrepancy**: Difference between DB and on-chain

### Recommended Alerts

- ⚠️ **Critical**: Pending balance > 10,000 sGHS
- ⚠️ **Critical**: Gas balance < minimum threshold
- ⚠️ **Warning**: Burn failure rate > 5%
- ⚠️ **Warning**: Reconciliation discrepancy > 1%
- ⚠️ **Info**: Scheduled burn executed

---

## Security Considerations

1. **Key Management**:
   - ✅ Private keys encrypted at rest (AES-256-GCM)
   - ✅ Key versioning for rotation
   - ⚠️ Consider HSM integration for production

2. **Access Control**:
   - ✅ Permission-based access to burn operations
   - ✅ Audit logging for all operations
   - ✅ Multi-signature for critical burns (future)

3. **Operational Security**:
   - ✅ Regular wallet rotation
   - ✅ Monitor for unauthorized access
   - ✅ Rate limiting on burn operations

---

## Testing Recommendations

1. **Unit Tests**:
   - Burn wallet selection logic
   - Pending balance calculations
   - Gas balance checks

2. **Integration Tests**:
   - Event listener reliability
   - Burn transaction execution
   - Reconciliation accuracy

3. **E2E Tests**:
   - Full redemption flow with burn
   - Wallet rotation process
   - Failure recovery scenarios

---

## Conclusion

The current burn wallet implementation is functional but requires enhancements for production readiness. Priority should be given to:

1. **Reliability**: Event replay, retry logic, gas monitoring
2. **Visibility**: Pending balance tracking, reconciliation
3. **Scalability**: Multiple wallets, batching, scheduling
4. **Security**: Rotation strategy, enhanced audit logging

Implementing these recommendations will significantly improve the robustness, maintainability, and security of the burn wallet system.

