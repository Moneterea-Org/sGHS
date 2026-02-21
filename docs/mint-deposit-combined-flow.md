# Deposit + Mint Combined Flow (no available balance)

## Why "Confirm Mint" does nothing

The **client backend** mint flow today:

1. **Validates** that the user has a `FiatBalance` and `availableBalance >= amount` (see `token-transactions.service.ts` ~614–627).
2. **Reserves** funds (decrements `availableBalance`), runs blockchain mint, then either **confirms** (updates token balance) or **rollbacks** (refunds `availableBalance`).

In the **new product flow**:

- Deposit and mint are **one combined** action: the amount the user deposits is the amount that is minted.
- There is **no** “available balance” in between; we don’t keep user fiat balance.
- So when the user clicks **Confirm Mint**, they typically have **no** (or zero) `FiatBalance` / `availableBalance` → the backend returns **400** (e.g. “No GHS balance found. Please deposit first.” or “Insufficient GHS balance”). The frontend may show this as a toast and nothing else, so it feels like “nothing happens.”

So the backend is **not** ready for the new flow: it still assumes “deposit first → balance credited → mint from balance.” We need to change it to “deposit and mint in one; mint is funded by the deposit, not by balance.”

---

## Target model: deposit → mint (no balance)

- **Deposit**: User initiates a deposit (bank / mobile money) for amount **X** with a reference. We create a **deposit** record (e.g. PENDING until we confirm payment).
- **Mint**: The **same** amount **X** is what we mint. We do **not** credit an “available balance” and then debit it for mint. Instead:
  - Either the mint is **tied to a specific deposit** (by `depositId` / `depositReference`), and when that deposit is **verified**, we execute the blockchain mint for **X** (no balance involved).
  - Or we have a **combined** “deposit-and-mint” request that creates both the deposit and a mint intent; when the deposit is verified, we run the mint.

So in both cases:

- **Deposit** goes to the **deposit** flow (create/update deposit record; when payment is confirmed, mark deposit as verified).
- **Mint** goes to the **mint** flow, but **authorization** comes from a **deposit** (or a combined deposit+mint intent), **not** from `FiatBalance.availableBalance`.
- We **stop using available balance** for mint (or we no longer credit it from deposits in this flow).

---

## What needs to change (backend)

### 1. Mint no longer uses `FiatBalance.availableBalance`

- **Current:** Mint validates and debits `FiatBalance.availableBalance`; on failure it refunds that balance.
- **New:** Mint is allowed only when it is **backed by a deposit** (see below). No read/write of `availableBalance` for this flow.

So in `token-transactions.service.ts` (and related code):

- Remove (or bypass) the checks that require `fiatBalance` and `availableBalance >= amount`.
- Remove the “reserve funds” step that decrements `availableBalance`.
- Remove the rollback that increments `availableBalance` on mint failure (for this flow).
- Keep: idempotency, user/wallet/chain/limits validation, and the actual blockchain mint + token balance updates.

### 2. Mint must be tied to a deposit (new path)

Two possible designs:

**Option A – Mint references a deposit (recommended)**

- **Deposit** flow stays as today: user initiates deposit (e.g. existing initiate-deposit API); we create a **deposit** record (e.g. `Deposit` or `FiatDeposit` with status PENDING/VERIFIED, amount, reference, user, etc.).
- **Mint** API is extended (or a new endpoint) so that in the “deposit-backed” flow it accepts:
  - `amount`, `chainId`, `walletId`, `idempotencyKey` (as today),
  - and **either** `depositId` **or** `depositReference` (and optionally `fiatAccountId` if needed).
- Backend logic:
  - Resolve deposit by `depositId` or `depositReference`; ensure it belongs to the user, status is PENDING or VERIFIED, and `deposit.amount >= mint amount`.
  - Do **not** check or update `FiatBalance.availableBalance`.
  - Optionally: mark the deposit as “consumed” or “linked to mint” so the same deposit cannot fund another mint.
  - Run existing chain/wallet/limits validation and blockchain mint; on success, update token balance and mint record; link mint to deposit (e.g. `mint.depositId`).

If the deposit is still PENDING when the user clicks “Confirm Mint”, you can either:

- **Immediate mint:** Create the mint record and run the blockchain mint immediately; when the deposit is later verified, you only update deposit status (no balance). Risk: user might not complete the deposit.
- **Mint when deposit verified:** Create a “mint intent” or “pending mint” linked to the deposit; when the deposit becomes VERIFIED, a job or webhook runs the actual blockchain mint. Safer, but user waits until deposit is confirmed.

**Option B – Combined “deposit and mint” endpoint**

- Single API call that creates both:
  - A **deposit** record (amount, reference, payment method, etc.).
  - A **mint** record (or intent) for the same amount, linked to that deposit.
- When the deposit is verified (by your existing process), you run the blockchain mint for the linked mint. Again, no `availableBalance` is used.

Functionally this is the same as Option A: mint is always tied to a deposit and does not use balance. The only difference is whether the client calls “initiate deposit” and “mint (with depositRef)” separately, or a single “deposit-and-mint” endpoint.

---

## Frontend alignment

- **Step 1 – Deposit:** User either selects a **previous deposit** (from pending list) or creates a **new** one (amount + reference). For a new one, the existing **initiate-deposit** API is used (deposit goes to deposit).
- **Step 2–4 – Chain, wallet, review:** Unchanged.
- **Confirm Mint:** Instead of calling the current mint API (which expects balance), the frontend should call:
  - Either the **new mint API** that accepts `depositId` or `depositReference` (and same amount, chainId, walletId, idempotencyKey),  
  - Or the **combined** deposit-and-mint API if you implement Option B.

So the frontend must send the **deposit reference or ID** (and possibly whether it’s “new” or “existing”) when confirming the mint. The backend then ties the mint to that deposit and does not use available balance.

---

## Summary

| Current behaviour | New behaviour |
|-------------------|---------------|
| Deposit credits `FiatBalance.availableBalance` (when verified). | Deposit does **not** credit available balance for this flow (or we don’t use it for mint). |
| Mint requires `availableBalance >= amount` and debits it. | Mint is allowed only when backed by a **deposit** (same amount); no balance check or debit. |
| Two separate concepts: “deposit” and “mint from balance.” | One logical flow: “deposit and mint”; mint is funded by the deposit record. |

**Next steps (backend):**

1. Introduce a way to **link a mint to a deposit** (e.g. `depositId` / `depositReference` on the mint request and in DB).
2. **Change mint validation** so that when `depositId`/`depositReference` is present, we validate against the deposit (and optionally limits), **not** against `FiatBalance.availableBalance`.
3. **Skip** reserve/refund of `FiatBalance` for this path; keep blockchain mint and token balance update.
4. (Optional) When a deposit is selected from “previous deposits,” ensure that deposit is still valid (e.g. not already used for another mint) and that its amount matches the mint amount.

Once the backend accepts a deposit-backed mint (and no longer requires available balance), “Confirm Mint” will succeed and the combined deposit + mint flow will work end-to-end.

---

## Will all other computations and logic work as before?

**Yes, with a few explicit adjustments.**

### Unchanged (works as before)

- **Mint limits (KYC tier, single/daily/monthly)** – Limits come from `LimitsService.getUserLimits()` (tier limits and "already minted" counts). They do **not** depend on `FiatBalance.availableBalance`. The same limit checks continue to apply; only the **source of funds** for the mint changes (deposit instead of balance).

- **Blockchain mint execution** – The actual on-chain mint (TokenMintService, tx hash, etc.) is unchanged. Only the **authorization** (deposit-backed vs balance-backed) changes.

- **Token balance updates** – On successful mint you still update `TokenBalance` and `TokenBalancePerChain`. No change there.

- **Idempotency, user/wallet/chain validation** – All of that stays; you're only swapping "balance check" for "deposit check" in the mint path.

- **Redemptions** – Redemptions (burn sGHS to pay out fiat) do not depend on users having an in-app fiat balance. They continue to work as before.

- **Client balance API** – The endpoint that returns `available` / `pending` can stay as-is. In the new model, users who only do deposit+mint will have 0 (or only pending) balance, which is correct.

### Needs adjustment

1. **Mint path (client backend)** – Add the deposit-backed mint path; optionally keep or remove the old balance-based path.

2. **Deposit verification (admin backend)** – When an admin marks a deposit as verified, the current code credits `FiatBalance.availableBalance`. For deposits **linked to a mint**, don't credit balance; instead mark the deposit verified and complete the mint flow (e.g. run the mint when deposit is verified).

3. **Optional: deposit initiation** – You can keep or skip updating `pendingBalance` for deposit-and-mint; no other logic depends on it.

4. **Admin dashboard** – "Total reserve" (sum of `availableBalance`) may be 0; that's correct. Add new metrics (e.g. pending mints) if needed.

5. **Ledger/audit** – For deposit-backed mints, use a different ledger shape (e.g. "Mint from deposit D123") or a minimal audit entry; same concept, payload may change.

### Summary

| Area | Works as before? | Note |
|------|------------------|------|
| Mint limits | Yes | Same limits; funding source changes only. |
| Blockchain mint + token balance | Yes | No change. |
| Idempotency, validation | Yes | Add deposit validation instead of balance. |
| Redemptions | Yes | Don't rely on user fiat balance. |
| Client balance API | Yes | Returns 0 / pending when no balance. |
| Mint service (client backend) | **Adjust** | Add deposit-backed path. |
| Deposit verification (admin) | **Adjust** | For deposit-linked mints: don't credit balance; complete mint. |
| Dashboard "total reserve" | **By design** | Can be 0; add metrics if needed. |
| Ledger/audit for mint | **Adjust** | Entry shape may differ for deposit-backed mints. |

So: **all other computations and logic can stay consistent**. The only required changes are (a) the new mint-from-deposit path and (b) deposit verification not crediting balance when the deposit is linked to a mint. The rest is optional.
