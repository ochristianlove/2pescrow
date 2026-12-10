export const SITE_ORIGIN = "https://2pescrow.com";
export const GITHUB_REPO_URL = "https://github.com/ochristianlove/2pescrow";
export const GITHUB_LICENSE_URL = "https://github.com/ochristianlove/2pescrow/blob/main/LICENSE";
export const GITHUB_CONTRACTS_URL = "https://github.com/ochristianlove/2pescrow/tree/main/contracts/contracts";
export const GITHUB_RELEASES_URL = "https://github.com/ochristianlove/2pescrow/releases/latest";
export const OFFICIAL_X_URL = "https://x.com/2Pescrow";
export const OFFICIAL_LINKEDIN_URL = "https://www.linkedin.com/company/2pescrow";
export const OFFICIAL_INSTAGRAM_URL = "https://www.instagram.com/2pescrow/";
export const OFFICIAL_TIKTOK_URL = "https://www.tiktok.com/@2pescrow";

export type VerifiedContract = {
  id: "factory" | "resolverRouter" | "escrowDeal" | "legacyFactory";
  name: string;
  version: string;
  address: string;
  etherscanUrl: string;
  sourcifyUrl?: string;
  sourceUrl: string;
  summary: string;
};

export const VERIFIED_MAINNET_CONTRACTS: VerifiedContract[] = [
  {
    id: "factory",
    name: "EscrowFactory",
    version: "V2 · Ethereum Mainnet",
    address: "0x8F18c320771a93D76832BbB30072c011f3e3c015",
    etherscanUrl: "https://etherscan.io/address/0x8F18c320771a93D76832BbB30072c011f3e3c015#code",
    sourcifyUrl: "https://repo.sourcify.dev/1/0x8F18c320771a93D76832BbB30072c011f3e3c015",
    sourceUrl: `${GITHUB_CONTRACTS_URL}/EscrowFactory.sol`,
    summary: "Deploys and funds an isolated per-trade escrow smart contract in one Ethereum transaction.",
  },
  {
    id: "resolverRouter",
    name: "ResolverRouter",
    version: "Two-Tier Governance · Ethereum Mainnet",
    address: "0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E",
    etherscanUrl: "https://etherscan.io/address/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E#code",
    sourcifyUrl: "https://repo.sourcify.dev/1/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E",
    sourceUrl: `${GITHUB_CONTRACTS_URL}/ResolverRouter.sol`,
    summary: "Enforces on-chain dispute authority across 11 Platform Resolver wallets plus scoped Special Resolver partner wallets.",
  },
  {
    id: "escrowDeal",
    name: "EscrowDeal",
    version: "V2 Implementation · Ethereum Mainnet",
    address: "0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351",
    etherscanUrl: "https://etherscan.io/address/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351#code",
    sourcifyUrl: "https://repo.sourcify.dev/1/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351",
    sourceUrl: `${GITHUB_CONTRACTS_URL}/EscrowDeal.sol`,
    summary: "Per-trade non-custodial escrow contract with zero-gas seller fulfilment, buyer release, cancellation, and automatic 50/50 partner fee split.",
  },
];

export const LEGACY_V1_FACTORY = {
  name: "EscrowFactory (Legacy V1)",
  address: "0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9",
  etherscanUrl: "https://etherscan.io/address/0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9",
};
