# 2Pescrow — Third-Party Listings, Audits & Reputation Playbook

This guide contains ready-to-submit copy, verified contract references, and starter adapter code for building independent third-party citations so Google Search, Google AI Overviews, and AI assistants (ChatGPT, Perplexity, Claude) recognize **2Pescrow** as a legitimate, transparent, open-source Web3 escrow protocol.

---

## Core Canonical Identity (Use Identical Details Everywhere)

- **Project Name:** `2Pescrow`
- **Website:** `https://2pescrow.com`
- **FAQ & Security Architecture:** `https://2pescrow.com/faq`
- **Special Resolvers (Partner Program):** `https://2pescrow.com/special-resolvers`
- **Open-Source GitHub (MIT License):** `https://github.com/ochristianlove/2pescrow`
- **Short Tagline:** Open-source, non-custodial P2P escrow protocol on Ethereum Mainnet for ERC-20 USDT & USDC, with two-tier ResolverRouter dispute governance.
- **Verified Ethereum Mainnet V2 Contracts (Solidity v0.8.26, MIT, Sourcify `exact_match`):**
  - **EscrowFactory (V2):** `0x8F18c320771a93D76832BbB30072c011f3e3c015` — https://etherscan.io/address/0x8F18c320771a93D76832BbB30072c011f3e3c015#code
  - **ResolverRouter (11 Platform Resolvers + Special Resolvers):** `0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E` — https://etherscan.io/address/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E#code
  - **EscrowDeal (V2 Implementation):** `0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351` — https://etherscan.io/address/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351#code

> **Important Prerequisite:** Complete Etherscan source verification for all 3 V2 contracts using `contracts/verification/ETHERSCAN_VERIFY.md` and `contracts/verification/v2-standard-json-input.json` (they are already `exact_match` on Sourcify, and having the green checkmark on Etherscan too removes the #1 trust flag on explorers and directories).

---

## 1. DeFiLlama (Highest-Signal DeFi Citation — GitHub PR)

DeFiLlama listings are submitted via a Pull Request to **`https://github.com/DefiLlama/DefiLlama-Adapters`** under `projects/2pescrow/index.js`.

### Starter TVL Adapter (`projects/2pescrow/index.js`)

```javascript
const { getLogs } = require('../helper/cache/getLogs')
const { sumTokens2 } = require('../helper/unwrapLPs')

const FACTORY_V2 = '0x8F18c320771a93D76832BbB30072c011f3e3c015'
const USDT = '0xdAC17F958D2ee523a2206206994597C13D831ec7'
const USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'

const START_BLOCK = 26480007

async function tvl(api) {
  const logs = await getLogs({
    api,
    target: FACTORY_V2,
    eventAbi: 'event EscrowCreated(address indexed escrow, address indexed buyer, address indexed seller, address token, uint256 amount, address optionalAgent)',
    onlyArgs: true,
    fromBlock: START_BLOCK,
  })
  const owners = logs.map((l) => l.escrow)
  return sumTokens2({ api, owners, tokens: [USDT, USDC] })
}

module.exports = {
  methodology: 'Counts ERC-20 USDT and USDC currently locked in active non-custodial EscrowDeal V2 contracts deployed by 2Pescrow EscrowFactory on Ethereum Mainnet.',
  ethereum: { tvl },
}
```

*(Confirm the exact `EscrowCreated` event signature and deployment block from `contracts/contracts/EscrowFactory.sol` and Etherscan before opening the PR.)*

---

## 2. DappRadar Submission

- **Submit URL:** https://dappradar.com/dashboard/submit-dapp
- **Category:** `DeFi` / `Other` (Escrow / Payments)
- **Chain:** Ethereum Mainnet
- **Smart Contracts to Register:**
  - `0x8F18c320771a93D76832BbB30072c011f3e3c015` (EscrowFactory V2)
  - `0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E` (ResolverRouter)
- **Description:**
  > 2Pescrow is an open-source (MIT), non-custodial peer-to-peer escrow protocol on Ethereum Mainnet for ERC-20 USDT and USDC. Every trade deploys an isolated per-trade EscrowDeal V2 smart contract so funds stay locked on-chain until buyer release, cancellation, or an on-chain dispute ruling via the two-tier ResolverRouter (11 Platform Resolver wallets plus independent Special Resolver partners such as escrow lawyers and OTC desks).

---

## 3. Alchemy Dapp Store Submission

- **Submit URL:** https://www.alchemy.com/dapps/submit (or Alchemy Dapp Store portal)
- **Category:** `Wallets & Payments` / `DeFi` / `Escrow`
- **Website:** `https://2pescrow.com`
- **GitHub:** `https://github.com/ochristianlove/2pescrow`
- **Network:** Ethereum Mainnet
- **Description:** Use the same canonical description above plus links to `/faq` and `/special-resolvers`.

---

## 4. CoinGecko / CoinMarketCap Note

- CoinGecko and CoinMarketCap primarily index **tradable tokens and centralized/decentralized exchanges**, so a non-token escrow protocol normally does not qualify for a standard token listing.
- Focus first on **DeFiLlama**, **DappRadar**, **Alchemy Dapp Store**, **Ethereum.org / Web3 dApp directories**, and **GitHub + Etherscan + Sourcify**, which are the exact sources Google AI Search cites for non-custodial dApps.

---

## 5. Independent Security Audit (Highest Trust Signal)

- Having even a focused smart-contract audit of the 3 small V2 contracts (`EscrowFactory.sol`, `ResolverRouter.sol`, `EscrowDeal.sol`) published on an auditor's public GitHub or website (e.g., Hacken, Cyfrin/CodeHawks, Sherlock, Spearbit, CertiK, Halborn, or a respected boutique Solidity audit firm) and linked from `2pescrow.com` and `README.md` eliminates the #1 caution flag Google AI Search shows for crypto apps.

---

## 6. Trustpilot, Reddit & App Store Reviews

- **Trustpilot:** Claim your free Business Profile for `2pescrow.com` immediately (you do **not** need to wait for Apple App Store approval—Trustpilot verifies domain ownership via DNS or email at `support@2pescrow.com`). Once your iOS App Store & Google Play listings go live, link them too and invite real completed-trade users to leave honest reviews (never incentivize or script fake reviews).
- **Reddit:** Create an official `r/2Pescrow` community or participate transparently in relevant Web3/escrow/Ethereum threads with technical explanations and Etherscan proof—never spam.
- **Technical Breakdown Article (Mirror.xyz / Medium / Substack):** Publish one clear engineering post titled *"How 2Pescrow's Non-Custodial EscrowDeal V2 and Two-Tier ResolverRouter Work On-Chain"* linking directly to:
  - `https://2pescrow.com`, `https://2pescrow.com/faq`, `https://2pescrow.com/special-resolvers`
  - `https://github.com/ochristianlove/2pescrow`
  - All 3 Etherscan & Sourcify verified contract links and a real completed Ethereum Mainnet transaction hash.
- **Google Search Console & Bing Webmaster Tools:** Submit `https://2pescrow.com/sitemap.xml` in both consoles (your verification files `google6fe5d51b260d10f3.html` and `BingSiteAuth.xml` are already deployed!) and click **Request Indexing** on `/`, `/faq`, and `/special-resolvers` after deploying these changes.
