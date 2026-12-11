# 2Pescrow Internal Security Review & Automated Audit Report

> **Transparency Notice:** This report is an **internal engineering security review and automated verification report**, not an independent third-party audit. Live Ethereum Mainnet V2 contracts are immutable, verified (`exact_match`) on Sourcify, and continuously scanned via GitHub Actions (Slither, Cyfrin Aderyn, Solhint, Hardhat invariant tests, CodeQL, and `npm audit`). An independent third-party audit is planned once funding is available.

**Review Date:** 2026-12-11  
**Repository:** `ochristianlove/2pescrow`  
**Scope:**
- Ethereum V2 Contracts (`contracts/contracts/EscrowDeal.sol`, `EscrowFactory.sol`, `ResolverRouter.sol`)
- Ethereum V1 Legacy Contracts (`contracts/recovered/EscrowDeal.sol`, `EscrowFactory.sol`)
- Tron V1/V2 Contracts (`contracts/tron/TronEscrowDeal.sol`, `TronEscrowFactory.sol`, `TronEscrowDealV2.sol`, `TronEscrowFactoryV2.sol`)
- Ethereum Funding & Nonce Recovery Engine (`apps/api/src/ethereumFunding.ts`, `ethereumFundingChain.ts`, `ethereumFundingRoutes.ts`)
- Backend Auth, Dispute Authorization & Indexer Ingest (`apps/api/src/auth.ts`, `disputeResolver.ts`, `indexerIngest.ts`, `index.ts`)

---

## 1. Executive Summary

2Pescrow's core Ethereum V2 escrow design is **fundamentally non-custodial and isolated**: each trade deploys its own EIP-1167 minimal proxy (`Clones.clone`) holding only that single trade's USDC or USDT, uses OpenZeppelin `ReentrancyGuard` + `SafeERC20`, locks the implementation contract constructor against initialization hijacking, keeps the 90/10 release fee split immutable on-chain, and enforces Special Resolver isolation on-chain in `ResolverRouter`.

This review verified **12/12 Hardhat smart contract & security invariant tests** and **19/19 offline API/funding client unit tests** (PostgreSQL-backed journal tests run in CI `funding-regression`), and identified **2 High**, **4 Medium**, and **4 Low** findings across smart contracts and the backend API — along with immediate operational mitigations and concrete fixes for the backend and future V3 contracts.

---

## 2. Critical Function Review

| Contract / Module | Function | Access Control | Security Assessment |
| :--- | :--- | :--- | :--- |
| `EscrowFactory` V2 | `createAndFund(...)` | Public (`msg.sender` is buyer) | Validates non-zero seller, `buyer != seller`, `amount > 0`, `whitelistedTokens[token]`. Uses `SafeERC20.safeTransferFrom`. **Note:** Does not restrict arbitrary `optionalAgent` or check `agentModeEnabled` (see **SC-M3**). |
| `EscrowDeal` V2 | `initialize(...)` | Public once (`!initialized`) | Implementation constructor sets `initialized = true`; clones initialize atomically inside `createAndFund`. Verified protected against re-init. |
| `EscrowDeal` V2 | `markFunded(uint256)` | `onlyFactory`, `State.Created` | Cannot be forged by buyers or third parties. |
| `EscrowDeal` V2 | `submitProof(bytes32)` | `onlySeller`, `nonReentrant` | Requires non-zero `proofHash`; transitions `Funded -> InProgress`. |
| `EscrowDeal` V2 | `approveRelease(bytes32)` | `onlyBuyer`, `nonReentrant` | Requires non-zero `proofHash` and matches `deliveryProofHash` if seller anchored one. Splits 90% seller / 10% protocol (50/50 with `optionalAgent` when set). State updates after transfers (mitigated by `nonReentrant` + USDC/USDT; see **SC-M1**). |
| `EscrowDeal` V2 | `requestCancel()` / `refuseCancel()` | Buyer / Seller, `nonReentrant` | Buyer cancel is request-only (cannot pull funds unilaterally). Seller cancel refunds `escrowAmount - cancelRefundCommission` to buyer. Dynamic `cancelRefundCommission` dependency noted in **SC-H1**. |
| `EscrowDeal` V2 | `openDispute()` / `withdrawDispute()` | Party / Opener / Resolver, `nonReentrant` | Preserves `stateBeforeDispute` (`Funded` or `InProgress`) and clears `disputeOpener` on withdrawal. |
| `EscrowDeal` V2 | `resolveDispute(bool)` | `factory.resolver()`, `nonReentrant` | Buyer favor returns 100% of `escrowAmount`; seller favor applies 90/10 split (and 50/50 Special Resolver fee split). |
| `ResolverRouter` | `resolveDispute` / `withdrawDispute` | `isResolver` OR scoped `isSpecialResolver` | Verified on-chain: Special Resolvers can ONLY act when `escrow.optionalAgent() == msg.sender`. |

---

## 3. Recovery System Verification

Reviewed `apps/api/src/ethereumFunding.ts`, `ethereumFundingChain.ts`, `ethereumFundingRoutes.ts`, and `packages/shared/src/escrowCompat.ts`:

- **Concurrency & Double-Spend Prevention:** PostgreSQL transaction-scoped advisory locks (`pg_advisory_xact_lock` on both buyer address and escrow ID) + unique active-attempt partial indexes serialize funding across multiple devices/API instances.
- **Confirmation Safety:** Enforces a 3-block confirmation buffer (`head = latest - 2n`) before binding or advancing funding state.
- **Lost-Hash Nonce Recovery:** Uses binary-search nonce lookup (`findNonceTransaction`) with a bounded 60-block scan fallback and 5-block reorg lookback to recover mined transactions even if the browser/wallet drops the hash.
- **On-Chain Integrity Verification:** `verifyChild` validates `factory` (against allowed V1 + V2 factories), `buyer`, `seller`, `token`, `escrowAmount`, and `state` directly from RPC state before marking any trade funded. Client-reported status is never trusted.
- **USDT Allowance & Simulation Guards:** Automatically performs `approve(spender, 0)` before `approve(spender, required)` when non-zero allowance is insufficient, runs `eth_call` simulation before prompting wallet signing, and fails closed on smart-account wallets lacking standard nonce semantics.
- **V1/V2 Bytecode Compatibility:** `escrowCompat.ts` inspects EIP-1167 proxy targets and 4-byte PUSH4 selectors (`approveRelease()` vs `approveRelease(bytes32)`) so existing V1 trades remain safely recoverable alongside V2 trades.
- **Known Limitation:** Direct accidental ERC-20 transfers sent outside `createAndFund` (surplus above `escrowAmount`) are not recoverable on-chain in V1/V2 clones (see **SC-L1**).

---

## 4. Emergency Protection Assessment

| Protection Mechanism | Live Mainnet V2 Status | Operational Runbook / V3 Improvement |
| :--- | :--- | :--- |
| **Pause New Escrows** | No `Pausable` modifier, **but `setToken(token, false)` halts new trades immediately** | Verified in `SecurityAudit.test.ts`: delisting USDC/USDT stops all new `createAndFund` calls while leaving existing escrows fully functional (non-custodial exit preserved). |
| **Compromised Resolver Key** | `ResolverRouter.removeResolver()` / `removeSpecialResolver()` | Revokes compromised wallet immediately; 11 Platform Resolvers provide liveness redundancy. |
| **Emergency Router Replacement** | `EscrowFactory.setResolver(newRouter)` | Allows atomic swap of the resolver router for all existing and new escrows. |
| **Owner Key Governance** | Single-key `Ownable` (EOA) | **Priority Action:** Transfer ownership of `EscrowFactory` and `ResolverRouter` to a Gnosis Safe multisig + TimelockController. |
| **API Abuse / Rate Limiting** | No Fastify rate-limit plugin in `apps/api/src/index.ts` | Add `@fastify/rate-limit` on auth and RPC proxy routes in addition to edge/reverse-proxy limits. |

---

## 5. Findings & Remediation Roadmap

### High Severity

#### [SC-H1] Single-Owner Admin Privileges Without Timelock or Multisig (`EscrowFactory`, `ResolverRouter`)
- **Location:** `contracts/contracts/EscrowFactory.sol` (lines 11, 87–114), `contracts/contracts/ResolverRouter.sol` (lines 17, 52–78)
- **Details:** Both contracts use single-step `Ownable`. Because `EscrowDeal` reads `factory.resolver()`, `factory.feeRecipient()`, and `factory.cancelRefundCommission()` dynamically at execution time, a compromised owner key could swap the resolver to rule disputed trades unilaterally, redirect fees, or raise `cancelRefundCommission` above `escrowAmount` to block seller cancellations (`"Trade too small"`).
- **Mitigation (Immediate — No Redeployment):** Transfer ownership of live `EscrowFactory` (`0x8F18c320771a93D76832BbB30072c011f3e3c015`) and `ResolverRouter` (`0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E`) to a **Gnosis Safe multisig** (2-of-3 or 3-of-5 hardware wallets) paired with an OpenZeppelin `TimelockController`.
- **V3 Fix:** Use `Ownable2Step`, snapshot fee/commission parameters into each `EscrowDeal` at creation time, and cap `cancelRefundCommission` and `creationFee`.

#### [API-H1] Unverified Wallet Linking Allows Account-Level Wallet Hijacking (`apps/api/src/index.ts`)
- **Location:** `apps/api/src/index.ts#L511-L536`, `apps/api/src/auth.ts#L198-L217`
- **Details:** `POST /v1/auth/link-wallet` accepts any `address` string from an authenticated user and runs `prisma.wallet.upsert` overwriting `userId: auth.id` and `verifiedAt: new Date()` **without verifying a cryptographic signature** (SIWE / `personal_sign` / Tron signature). Because `userMayMutateEscrow` grants trade API access based on linked wallet addresses, an attacker who knows a party's public wallet address can claim it in the DB to gain off-chain API access to that party's trades (chat/disputes/timeline). **On-chain funds are NOT at risk** because signing blockchain transactions still requires the real wallet private key.
- **Remediation:** Require a server-issued single-use nonce challenge signed by the wallet (`viem.verifyMessage` for EVM, `tronWeb.trx.verifyMessageV2` for Tron) before linking or transferring a wallet record, and reject overwriting a wallet already verified by another user without fresh proof of ownership.

### Medium Severity

#### [SC-M1] State Transitions Occur After External Token Transfers (Checks-Effects-Interactions) & Missing ReentrancyGuard on Tron
- **Location:** `contracts/contracts/EscrowDeal.sol#L139-L141`, `#L173-L177`, `#L211-L218`; `contracts/tron/TronEscrowDealV2.sol#L109-L111`, `#L142-L144`, `#L187-L194`
- **Details:** `_transition(...)` is invoked after `safeTransfer` / `transfer`. On Ethereum V1/V2, `nonReentrant` and standard USDC/USDT prevent reentrancy; however, **Tron contracts lack `ReentrancyGuard`** and use raw `ITRC20.transfer()` return checks rather than `SafeERC20`.
- **Remediation:** In any future V3 or Tron upgrade, move `_transition(...)` strictly before external token transfers (CEI pattern) and add `ReentrancyGuard` + safe transfer wrappers to Tron contracts.

#### [SC-M2] Missing Zero-Address Checks & Fee Caps on `EscrowFactory` Admin Setters
- **Location:** `contracts/contracts/EscrowFactory.sol#L87-L110`
- **Details:** `setFeeRecipient(address(0))` or `setResolver(address(0))` is not blocked (unlike `TronEscrowFactoryV2.sol`), which could temporarily break releases/funding/disputes if misconfigured. `setCreationFee` and `setCancelRefundCommission` have no upper cap.
- **Remediation:** Enforce multisig review + simulation checklists before any live setter call; add `require(addr != address(0))` and hard caps (`MAX_CREATION_FEE`, `MAX_CANCEL_COMMISSION`) in V3.

#### [SC-M3] Arbitrary `optionalAgent` Accepted in `createAndFund` & Missing `factory.isEscrow` Check in `ResolverRouter`
- **Location:** `contracts/contracts/EscrowFactory.sol#L62-L85`, `contracts/contracts/ResolverRouter.sol#L107-L123`
- **Details:** `createAndFund` allows any buyer-supplied `optionalAgent` address without verifying `optionalAgent` is a registered Special Resolver. A buyer who specifies their own secondary wallet as `optionalAgent` diverts 50% of the 10% protocol fee (5% of trade) back to themselves; specifying a USDC/USDT-blacklisted address blocks fee distribution on release. Additionally, `ResolverRouter` does not check `factory.isEscrow(escrow)` (low direct impact since the router holds no funds).
- **Remediation:** In V3, validate `optionalAgent == address(0) || resolverRouter.isSpecialResolver(optionalAgent)` inside `createAndFund` and validate `factory.isEscrow(escrow)` in `ResolverRouter`.

#### [API-M1] Permissive CORS (`origin: true`) and Missing Application-Level Rate Limiting
- **Location:** `apps/api/src/index.ts#L334`, `#L397-L493`
- **Details:** Fastify registers `cors({ origin: true })` (reflecting arbitrary origins) and has no `@fastify/rate-limit` middleware protecting `/v1/auth/magic-link` (SMTP spam), `/v1/auth/admin/login` (password brute-force), or `/v1/ethereum/rpc` (upstream RPC quota exhaustion).
- **Remediation:** Restrict CORS origins to `config.webOrigin` (+ known mobile/app origins) and add `@fastify/rate-limit` with strict per-IP/per-email limits on auth and RPC proxy routes.

### Low / Informational

#### [SC-L1] Direct Surplus ERC-20 Transfers Stay Locked in Escrow Clones
- **Location:** `contracts/contracts/EscrowDeal.sol#L136-L142`, `#L168-L179`, `#L203-L220`
- **Details:** Only `escrowAmount` is distributed upon completion, cancellation, or dispute resolution. Any tokens sent directly to the clone address above `escrowAmount` remain locked. (Also relevant to TVL adapters: exclude `Completed`/`Cancelled`/`Resolved` escrows when summing balances.)

#### [SC-L2] No Fee-on-Transfer / Rebasing Token Support
- **Details:** `createAndFund` assumes exact balance transfer. Operational rule: **only whitelist standard ERC-20 stablecoins (USDC, USDT) without transfer fees.**

#### [SC-L3] Unused State Variables (`buyerFavorBps`, `agentModeEnabled`)
- **Location:** `contracts/contracts/EscrowFactory.sol#L23-L25`
- **Details:** `buyerFavorBps` (9000) is never applied (buyer-favor rulings refund 100% of `escrowAmount`), and `agentModeEnabled` is never checked in `createAndFund`. Remove or wire cleanly in V3 to avoid confusion during external audits.

#### [SC-L4] No On-Chain Timeout / Auto-Expiry Fallback
- **Details:** Unresponsive counterparties are resolved via `openDispute()` + `ResolverRouter` (11 Platform Resolvers) rather than automatic time-locks. Ensure resolver key availability and monitoring.

---

## 6. Continuous Automated Security Pipeline

Configured in `.github/workflows/security.yml` with configs `contracts/slither.config.json`, `contracts/aderyn.toml`, and `contracts/.solhint.json`:

1. **Hardhat Invariant Suite:** Runs `EscrowDeal.test.ts` and `SecurityAudit.test.ts` on every push/PR.
2. **Slither (Multi-Version):** Scans Ethereum V2 (`0.8.26`), Legacy V1 (`0.8.24`), Tron V1/V2 (`0.8.20`), and automatically discovers future `v3+` contract folders, publishing SARIF findings to GitHub's **Security -> Code Scanning** tab.
3. **Cyfrin Aderyn:** Scans all Solidity contracts under `contracts/` and publishes both Markdown and SARIF reports.
4. **Solhint + `npm audit` + GitHub CodeQL:** Lints Solidity and continuously scans backend, web, and mobile TypeScript code and dependencies.
