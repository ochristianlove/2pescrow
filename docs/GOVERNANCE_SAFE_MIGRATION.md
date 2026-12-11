# 2Pescrow Safe Multisig Governance Migration Guide

This guide documents how to upgrade administrative ownership of 2Pescrow's live Ethereum Mainnet contracts from a single EOA to a **2-of-3 Safe (Gnosis Safe) multisig** with **zero contract redeployment** and **zero disruption** to buyers, sellers, or the 11 Platform Resolvers.

> **Important:** Live V2 contracts use single-step `Ownable.transferOwnership(address)`. Always verify the deployed Safe address on-chain using `contracts/scripts/verify-governance.ts` and test a dummy transaction from the Safe **before** transferring ownership.

---

## Contracts Covered

| Contract | Mainnet Address | Admin Functions Protected |
| :--- | :--- | :--- |
| `EscrowFactory` (V2 Active) | `0x8F18c320771a93D76832BbB30072c011f3e3c015` | `setResolver`, `setFeeRecipient`, `setToken`, `setCreationFee`, `setCancelRefundCommission`, `transferOwnership` |
| `ResolverRouter` (Two-Tier) | `0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E` | `addResolver`, `removeResolver`, `addSpecialResolver`, `removeSpecialResolver`, `transferOwnership` |
| `EscrowFactory` (V1 Legacy) | `0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9` | Legacy V1 admin controls |

*Note: `EscrowDeal` V2 implementation (`0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351`) is immutable and has no owner.*

---

## Step-by-Step Migration Checklist

### Step 1 — Prepare 3 Independent Signer Wallets
- Prepare **3 separate Ethereum wallets** (strongly recommended: hardware wallets such as Ledger, Trezor, or GridPlus).
- Store each device and its recovery seed phrase in **separate physical locations** (never store 2-of-3 seed phrases on the same device or cloud account).
- Keep your **11 Platform Resolver wallets** separate from the Safe signers so daily dispute resolution stays fast and isolated.

### Step 2 — Create Your 2-of-3 Safe on Ethereum Mainnet
1. Open the official Safe interface: **https://app.safe.global**
2. Select **Ethereum** network and click **Create Account**.
3. Name it (e.g., `2Pescrow Governance Safe`).
4. Add your **3 signer addresses** and set the threshold to **2 out of 3**.
5. Deploy the Safe and copy the exact checksummed Safe address (`0x...`).

### Step 3 — Verify & Test the Safe BEFORE Transferring Ownership
1. Run the read-only pre-flight script against your new Safe address:
   ```bash
   npx tsx contracts/scripts/verify-governance.ts 0xYOUR_SAFE_ADDRESS
   ```
   Confirm it prints `PASS` with the exact `2 of 3` signers and `Safe Version`.
2. Send a tiny amount of ETH (e.g. `0.001 ETH`) to the Safe, then send it back out using **2 of your 3 signers** to prove both hardware signers work end-to-end before giving the Safe ownership of live contracts.

### Step 4 — Transfer Ownership (One Contract at a Time)
From the **current owner wallet** (via Etherscan *Write Contract* or a verified local script after simulating):
1. `ResolverRouter` (`0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E`) -> `transferOwnership(0xYOUR_SAFE_ADDRESS)`
2. `EscrowFactory` V2 (`0x8F18c320771a93D76832BbB30072c011f3e3c015`) -> `transferOwnership(0xYOUR_SAFE_ADDRESS)`
3. `EscrowFactory` V1 (`0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9`) -> `transferOwnership(0xYOUR_SAFE_ADDRESS)`

### Step 5 — Confirm & Publish Transparently
1. Re-run the read-only verification check:
   ```bash
   npx tsx contracts/scripts/verify-governance.ts
   ```
   Confirm all three contracts now show `Owner: 0xYOUR_SAFE_ADDRESS [Smart Contract (Multisig / Timelock)]`.
2. Update `SECURITY.md`, `docs/SECURITY_AUDIT.md`, and the website FAQ to publish the verified Safe address and `2-of-3` governance threshold so what is published matches on-chain reality 100%.
3. Retire the old deployer EOA from admin use.
