# Security Policy — 2Pescrow

2Pescrow is a non-custodial peer-to-peer escrow protocol on Ethereum Mainnet. Every trade deploys an isolated EIP-1167 minimal-proxy smart contract (`EscrowDeal`) so user funds are never pooled across trades.

## Audit Status & Transparency

- **Current Status:** Open-source (MIT), Sourcify `exact_match`-verified bytecode, continuous automated static analysis (Slither, Cyfrin Aderyn, Solhint, CodeQL, Hardhat invariant tests), and an internal engineering security review documented in [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md).
- **Independent Third-Party Audit:** **Not yet completed.** 2Pescrow is currently bootstrapped; we commit to commissioning an independent third-party smart contract security audit once protocol revenue or grant funding is available, and publishing the unedited report in this repository.
- We do not represent automated scans or internal reviews as an independent third-party audit.

## Verified Mainnet Smart Contracts

| Component | Version | Network | Address | Verification |
| :--- | :--- | :--- | :--- | :--- |
| `EscrowFactory` | V2 (Active) | Ethereum Mainnet | `0x8F18c320771a93D76832BbB30072c011f3e3c015` | [Sourcify `exact_match`](https://repo.sourcify.dev/1/0x8F18c320771a93D76832BbB30072c011f3e3c015) |
| `ResolverRouter` | V2 (Two-Tier) | Ethereum Mainnet | `0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E` | [Sourcify `exact_match`](https://repo.sourcify.dev/1/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E) |
| `EscrowDeal` (Impl) | V2 (Active) | Ethereum Mainnet | `0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351` | [Sourcify `exact_match`](https://repo.sourcify.dev/1/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351) |
| `EscrowFactory` | V1 (Legacy) | Ethereum Mainnet | `0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9` | Legacy support for existing V1 trades |

## Automated Security Checks

Every push, pull request, and weekly scheduled run executes `.github/workflows/security.yml`:

- **Slither** static analysis across **all Solidity contract versions** (Ethereum V2 `0.8.26`, Legacy V1 `0.8.24`, Tron V1/V2 `0.8.20`, and auto-discovered future versions `v3+`)
- **Cyfrin Aderyn** static analysis across `contracts/`
- **Hardhat** smart contract security & invariant test suite (`contracts/test/EscrowDeal.test.ts` and `contracts/test/SecurityAudit.test.ts`)
- **Solhint** Solidity security linter
- **GitHub CodeQL** (`security-extended`) for the API, Web, Mobile, and Shared TypeScript packages
- **npm audit** dependency vulnerability check

## Emergency Protection & Incident Response

- **Halting New Trades Without Freezing Active Escrows:** Calling `EscrowFactory.setToken(token, false)` immediately halts creation of new escrows for that token while allowing all existing active `EscrowDeal` clones to settle, cancel, or resolve disputes non-custodially.
- **Dispute Resolution Redundancy:** `ResolverRouter` supports 11 Platform Resolver wallets plus strictly scoped Special Resolver partners (`escrow.optionalAgent() == msg.sender`). Compromised or inactive resolver keys can be revoked immediately via `removeResolver` / `removeSpecialResolver`.
- **Governance Hardening Roadmap:** Migrating `EscrowFactory` and `ResolverRouter` ownership to a hardware-backed Gnosis Safe multisig + TimelockController (no contract redeployment required).

## Responsible Disclosure

If you discover a security vulnerability in any 2Pescrow smart contract, backend API, or web/mobile client:

1. **Do NOT open a public GitHub issue or exploit it on Mainnet.**
2. Report privately via **GitHub Security Advisories** (`Security` -> `Advisories` -> `Report a vulnerability` on this repository) or email **security@2pescrow.com**.
3. Include affected contract address / file path, reproduction steps (Hardhat/Foundry PoC preferred), and estimated impact.
4. **Target Response SLA:**
   - Initial acknowledgment: within **24 hours**
   - Triage & severity confirmation: within **72 hours**
   - Coordinated disclosure after remediation / mitigation is deployed
