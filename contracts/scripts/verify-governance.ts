import { createPublicClient, formatEther, formatGwei, http, isAddress, parseAbi, type Address } from "viem";
import { mainnet } from "viem/chains";

const RPC_URL = process.env.ETHEREUM_RPC_URL || "https://ethereum-rpc.publicnode.com";

const LIVE_CONTRACTS = [
  {
    name: "EscrowFactory (V2 Active)",
    address: "0x8F18c320771a93D76832BbB30072c011f3e3c015" as Address,
  },
  {
    name: "ResolverRouter (Two-Tier Governance)",
    address: "0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E" as Address,
  },
  {
    name: "EscrowFactory (V1 Legacy)",
    address: "0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9" as Address,
  },
];

const OWNABLE_ABI = parseAbi([
  "function owner() view returns (address)",
  "function transferOwnership(address newOwner)",
]);

const SAFE_ABI = parseAbi([
  "function getThreshold() view returns (uint256)",
  "function getOwners() view returns (address[])",
  "function VERSION() view returns (string)",
]);

async function fetchEthUsdPrice(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd",
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { ethereum?: { usd?: number } };
    return typeof json.ethereum?.usd === "number" ? json.ethereum.usd : null;
  } catch {
    return null;
  }
}

async function main() {
  const client = createPublicClient({
    chain: mainnet,
    transport: http(RPC_URL, { timeout: 10_000 }),
  });

  const targetSafeArg = process.argv[2] || process.env.TARGET_SAFE_ADDRESS || "";
  const [blockNumber, gasPrice, ethUsd] = await Promise.all([
    client.getBlockNumber(),
    client.getGasPrice(),
    fetchEthUsdPrice(),
  ]);

  console.log("=== 2Pescrow Ethereum Mainnet Governance Check (Read-Only) ===");
  console.log(`Block: ${blockNumber.toString()}`);
  console.log(`Gas Price: ${formatGwei(gasPrice)} gwei`);
  if (ethUsd) console.log(`ETH Price: $${ethUsd.toFixed(2)} USD`);
  console.log("");

  const owners = new Map<string, Address>();
  for (const c of LIVE_CONTRACTS) {
    const owner = await client.readContract({
      address: c.address,
      abi: OWNABLE_ABI,
      functionName: "owner",
    });
    const code = await client.getBytecode({ address: owner });
    const ownerType = code && code !== "0x" ? "Smart Contract (Multisig / Timelock)" : "EOA (Single Key Wallet)";
    owners.set(c.address, owner);
    console.log(`- ${c.name}`);
    console.log(`  Contract: ${c.address}`);
    console.log(`  Owner:    ${owner} [${ownerType}]`);
  }

  // Standard gas estimates (Safe 1.4.1 proxy deploy ~260k gas; Ownable.transferOwnership ~30k-45k gas each)
  const SAFE_DEPLOY_GAS = 270_000n;
  const TRANSFER_OWNERSHIP_GAS = 45_000n;
  const totalGas = SAFE_DEPLOY_GAS + TRANSFER_OWNERSHIP_GAS * BigInt(LIVE_CONTRACTS.length);
  const deployEth = Number(formatEther(SAFE_DEPLOY_GAS * gasPrice));
  const transferEth = Number(formatEther(TRANSFER_OWNERSHIP_GAS * gasPrice));
  const totalEth = Number(formatEther(totalGas * gasPrice));

  console.log("\n=== Estimated Mainnet Gas Costs (No Transactions Sent) ===");
  console.log(
    `- Deploy 2-of-3 Safe (~270,000 gas): ${deployEth.toFixed(6)} ETH` +
      (ethUsd ? ` (~$${(deployEth * ethUsd).toFixed(2)})` : ""),
  );
  console.log(
    `- transferOwnership per contract (~45,000 gas): ${transferEth.toFixed(6)} ETH` +
      (ethUsd ? ` (~$${(transferEth * ethUsd).toFixed(2)})` : ""),
  );
  console.log(
    `- Total (1 Safe + 3 ownership transfers): ${totalEth.toFixed(6)} ETH` +
      (ethUsd ? ` (~$${(totalEth * ethUsd).toFixed(2)})` : ""),
  );

  if (targetSafeArg) {
    console.log("\n=== Target Safe Pre-Flight Safety Verification ===");
    if (!isAddress(targetSafeArg)) {
      throw new Error(`Invalid Ethereum address: ${targetSafeArg}`);
    }
    const safeAddr = targetSafeArg as Address;
    const code = await client.getBytecode({ address: safeAddr });
    if (!code || code === "0x") {
      throw new Error(`ABORT: ${safeAddr} has NO contract bytecode on Ethereum Mainnet (it is not a deployed Safe).`);
    }
    const [version, threshold, safeOwners] = await Promise.all([
      client.readContract({ address: safeAddr, abi: SAFE_ABI, functionName: "VERSION" }),
      client.readContract({ address: safeAddr, abi: SAFE_ABI, functionName: "getThreshold" }),
      client.readContract({ address: safeAddr, abi: SAFE_ABI, functionName: "getOwners" }),
    ]);
    console.log(`Safe Address: ${safeAddr}`);
    console.log(`Safe Version: ${version}`);
    console.log(`Threshold:    ${threshold.toString()} of ${safeOwners.length}`);
    console.log(`Signers:      ${safeOwners.join(", ")}`);
    if (threshold < 2n || safeOwners.length < 3) {
      console.warn("WARNING: Recommended production governance threshold is at least 2-of-3 signers.");
    } else {
      console.log("PASS: Target Safe is deployed on Ethereum Mainnet with a valid M-of-N threshold.");
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
