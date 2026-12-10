# 2Pescrow — Open-Source Non-Custodial P2P Escrow on Ethereum

**Official Website:** [https://2pescrow.com](https://2pescrow.com)  
**FAQ & Security Architecture:** [https://2pescrow.com/faq](https://2pescrow.com/faq)  
**Special Resolvers (Partner Escrow Infrastructure):** [https://2pescrow.com/special-resolvers](https://2pescrow.com/special-resolvers)  
**Terms & Privacy:** [Terms of Service](https://2pescrow.com/terms) · [Privacy Policy](https://2pescrow.com/privacy)  
**Official Profiles:** [X (@2Pescrow)](https://x.com/2Pescrow) · [LinkedIn](https://www.linkedin.com/company/2pescrow) · [Instagram](https://www.instagram.com/2pescrow/) · [TikTok](https://www.tiktok.com/@2pescrow)  
**License:** [MIT License](./LICENSE)

2Pescrow is an open-source, non-custodial peer-to-peer (P2P) escrow protocol for ERC-20 **USDT** and **USDC** on Ethereum Mainnet (with optional TRON TRC-20 support). Every trade deploys an isolated per-trade escrow smart contract (`EscrowDeal` V2 via EIP-1167 minimal proxy) so funds sit directly on-chain until buyer release, mutual/seller cancellation, or an on-chain dispute ruling. **2Pescrow never holds user private keys, seed phrases, or escrowed tokens in company custody.**

---

## Verified Ethereum Mainnet Smart Contracts (V2)

All live Ethereum Mainnet V2 contracts are compiled with Solidity `v0.8.26+commit.8a97fa7a` (MIT license) and verified (`exact_match` on Sourcify, matching the source in [`contracts/contracts/`](./contracts/contracts)):

| Contract | Ethereum Mainnet Address | Verification & Explorer | Role |
| :--- | :--- | :--- | :--- |
| **EscrowFactory (V2)** | `0x8F18c320771a93D76832BbB30072c011f3e3c015` | [Etherscan](https://etherscan.io/address/0x8F18c320771a93D76832BbB30072c011f3e3c015#code) · [Sourcify](https://repo.sourcify.dev/1/0x8F18c320771a93D76832BbB30072c011f3e3c015) | Deploys and funds per-trade `EscrowDeal` minimal proxies in a single transaction |
| **ResolverRouter** | `0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E` | [Etherscan](https://etherscan.io/address/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E#code) · [Sourcify](https://repo.sourcify.dev/1/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E) | Two-tier on-chain dispute router (11 Platform Resolvers + scoped Special Resolver partners) |
| **EscrowDeal (V2 Implementation)** | `0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351` | [Etherscan](https://etherscan.io/address/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351#code) · [Sourcify](https://repo.sourcify.dev/1/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351) | Per-trade escrow logic: non-custodial locking, zero-gas seller fulfilment, release, cancel, and dispute settlement |
| **Legacy EscrowFactory (V1)** | `0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9` | [Etherscan](https://etherscan.io/address/0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9) | Preserved for backward compatibility with earlier V1 trades |

Supported Ethereum Mainnet tokens:
- **USDT (ERC-20):** `0xdAC17F958D2ee523a2206206994597C13D831ec7`
- **USDC (ERC-20):** `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`

---

## Two-Tier Dispute Governance (`ResolverRouter`)

Dispute resolution on 2Pescrow is enforced transparently on-chain by [`contracts/contracts/ResolverRouter.sol`](./contracts/contracts/ResolverRouter.sol):

1. **Tier 1 — 11-Wallet Platform Resolver Pool (`isResolver`):**
   General platform disputes are governed by an on-chain registry of **11 authorized Platform Resolver wallets** configured on `ResolverRouter` (`0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E`). Resolvers can only execute two contract-enforced outcomes on a disputed escrow: refund the principal to the buyer, or release the trade payout to the seller with the protocol fee. Resolvers can never redirect escrowed funds to an arbitrary address or to themselves on standard trades.
2. **Tier 2 — Scoped Special Resolver Partners (`isSpecialResolver`):**
   Established escrow services, OTC desks, and licensed escrow lawyers can operate their own non-custodial escrow practice on top of 2Pescrow. Their dedicated Ethereum wallet is registered on `ResolverRouter` and strictly scoped on-chain (`escrow.optionalAgent() == msg.sender`) so they can **only** resolve disputes for trades opened by their own referred clients—never general platform trades. On completed partner trades, `EscrowDeal` V2 automatically splits the 10% protocol fee **50/50 on-chain** between the Special Resolver wallet and the protocol `feeRecipient`.

Learn more or apply at [https://2pescrow.com/special-resolvers](https://2pescrow.com/special-resolvers).

---

## On-Chain Escrow State Machine (`EscrowDeal` V2)

`Created → Funded → InProgress → Completed | Cancelled | Disputed → Resolved`

- **Fund:** Buyer deposits `escrowAmount + $1` creation fee through `EscrowFactory.createAndFund(...)`. Tokens are held directly inside the trade's isolated `EscrowDeal` proxy contract.
- **Fulfilment:** Seller delivers off-chain in the shared trade room with zero gas required, or optionally anchors a proof hash on-chain via `submitProof(bytes32)`.
- **Release (`approveRelease`):** Buyer releases the trade after verifying delivery: **90%** goes to the seller and **10%** goes to the protocol fee recipient (or split 50/50 on-chain with `optionalAgent` on Special Resolver partner trades).
- **Cancel (`requestCancel`):** Seller can close and refund the escrowed principal back to the buyer; buyer can request cancellation and seller can accept or refuse.
- **Dispute (`openDispute` → `resolveDispute` / `withdrawDispute`):** Either party may open a dispute while Funded or InProgress. Only an authorized `ResolverRouter` wallet may settle a dispute on-chain:
  - **Buyer favor (`buyerFavor = true`):** 100% of `escrowAmount` refunded directly to the buyer.
  - **Seller favor (`buyerFavor = false`):** 90% to the seller and 10% protocol fee (split 50/50 with `optionalAgent` on Special Resolver trades).
  - **Withdraw (`withdrawDispute`):** The dispute opener or an authorized resolver can withdraw the dispute and return the trade to its prior active state.

---

## Monorepo Layout

```text
contracts/          Solidity EscrowFactory, ResolverRouter, EscrowDeal V2 (Ethereum EVM)
apps/api/           Node.js + Fastify + Prisma REST & WebSocket API
apps/indexer/       Ethereum event watcher -> API ingest
apps/indexer-tron/  TRON event watcher -> API ingest
apps/web/           Vite React web app (2pescrow.com)
apps/mobile/        Expo native iOS & Android apps
packages/shared/    Shared ABIs, V1/V2 compatibility detection, 8-language i18n
docker/             Production Dockerfiles
```

## Quick Start (Local Development)

```bash
cp .env.example .env
npm install
npm run compile -w @2pescrow/contracts
npm run test:contracts
docker compose up --build
```

- Web app: `http://localhost:3003`
- API health check: `http://localhost:3002/health`
- Signed Android APK releases: [GitHub Releases](https://github.com/ochristianlove/2pescrow/releases/latest)

## License

MIT — see [`LICENSE`](./LICENSE).
