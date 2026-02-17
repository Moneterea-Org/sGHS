# Debugging Redemption Monitoring

## Issue: AWAITING_SGHS Transaction Not Detected

If you have a redemption in `AWAITING_SGHS` status but the transaction was sent and not detected, follow these steps:

## Quick Fix: Manual Check

### 1. Use the API Endpoint

```bash
# Check without transaction hash (searches blockchain)
POST /api/staff/redemptions/{redemptionId}/check-tx

# Check with specific transaction hash (verifies exact transaction)
POST /api/staff/redemptions/{redemptionId}/check-tx
Body: { "txHash": "0x..." }
```

### 2. Check Logs

Look for these log messages:
- `🔍 Checking redemption {id}: Looking for Transfer from...`
- `📊 Found X Transfer event(s) to burn wallet...`
- `✅ Found matching transaction...` (success)
- `⚠️ Found X transfer(s) but none matched...` (found transfers but mismatch)

## Common Issues

### Issue 1: Block Range Too Small
**Symptom:** Transaction exists but not found in checked blocks

**Solution:** 
- Increased `MAX_BLOCKS_TO_CHECK` from 1000 to 5000
- Now checks from redemption creation time with 30-minute buffer
- Should catch transactions even if sent before redemption was created

### Issue 2: Address Mismatch
**Symptom:** Transfers found but addresses don't match

**Check:**
- User wallet address in redemption matches sender address
- Burn wallet address matches recipient address
- Addresses are normalized (lowercase) for comparison

**Debug:** Check logs for address comparison details

### Issue 3: Amount Mismatch
**Symptom:** Transfers found but amount doesn't match

**Check:**
- Expected amount in redemption matches sent amount
- Tolerance is 0.01 sGHS (1 cent)
- Decimals are handled correctly (2 decimals for sGHS)

**Debug:** Check logs for amount comparison details

### Issue 4: Transaction Not Confirmed Yet
**Symptom:** Transaction sent but not yet in a block

**Solution:**
- Wait for transaction confirmation (usually 1-2 blocks)
- Cron job will check again in 30 seconds

### Issue 5: Wrong Chain
**Symptom:** Transaction on different chain than redemption

**Check:**
- Redemption `chainId` matches transaction chain
- Burn wallet is configured for that chain

## Enhanced Logging

The service now logs:
- 🔍 Search details (addresses, blocks, amounts)
- 📊 Number of events found
- ✅ Successful matches
- ⚠️ Mismatches with details
- ❌ Errors

## Manual Verification Steps

1. **Get Redemption Details:**
   ```bash
   GET /api/staff/redemptions/{redemptionId}
   ```

2. **Check Transaction on Block Explorer:**
   - Use `userTxHash` if available
   - Or search by user wallet address → burn wallet address

3. **Verify Details Match:**
   - From address = User wallet address
   - To address = Burn wallet address  
   - Amount = Redemption cryptoAmount (within 0.01 tolerance)

4. **Check Block Range:**
   - Transaction block number should be within checked range
   - Check logs for `checking blocks X-Y`

5. **Manual Check via API:**
   ```bash
   POST /api/staff/redemptions/{redemptionId}/check-tx
   Body: { "txHash": "0x..." }
   ```

## Testing

### Test with Known Transaction
```bash
POST /api/staff/redemptions/{redemptionId}/check-tx
{
  "txHash": "0x1234..."
}
```

Response will show:
- `found: true/false` - Transaction exists
- `matches: true/false` - Matches redemption criteria
- `details` - Full comparison (addresses, amounts)
- `error` - If mismatch, explains why

## Next Steps

1. **Check the logs** - Look for the 🔍 messages
2. **Use manual check API** - Test with the redemption ID
3. **Verify transaction details** - Compare on block explorer
4. **Check block range** - Ensure transaction is within checked blocks

## If Still Not Working

1. Check if cron job is running (look for "Checking X AWAITING_SGHS redemptions" logs)
2. Verify burn wallet is configured for the chain
3. Verify contract is initialized for the chain
4. Check RPC provider is working (test with `provider.getBlockNumber()`)
5. Verify addresses match exactly (case-insensitive but check format)

