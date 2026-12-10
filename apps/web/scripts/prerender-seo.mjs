import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, "..");
const distDir = path.join(webDir, "dist");
const baseIndexPath = path.join(distDir, "index.html");

if (!fs.existsSync(baseIndexPath)) {
  throw new Error(`Missing built index.html at ${baseIndexPath}`);
}

const SITE_ORIGIN = "https://2pescrow.com";
const GITHUB_REPO = "https://github.com/ochristianlove/2pescrow";
const GITHUB_LICENSE = "https://github.com/ochristianlove/2pescrow/blob/main/LICENSE";

const CONTRACTS = [
  {
    name: "EscrowFactory (V2)",
    address: "0x8F18c320771a93D76832BbB30072c011f3e3c015",
    etherscan: "https://etherscan.io/address/0x8F18c320771a93D76832BbB30072c011f3e3c015#code",
    sourcify: "https://repo.sourcify.dev/1/0x8F18c320771a93D76832BbB30072c011f3e3c015",
    source: `${GITHUB_REPO}/blob/main/contracts/contracts/EscrowFactory.sol`,
    summary: "Deploys and funds an isolated per-trade escrow smart contract in one Ethereum transaction.",
  },
  {
    name: "ResolverRouter (Two-Tier Governance)",
    address: "0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E",
    etherscan: "https://etherscan.io/address/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E#code",
    sourcify: "https://repo.sourcify.dev/1/0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E",
    source: `${GITHUB_REPO}/blob/main/contracts/contracts/ResolverRouter.sol`,
    summary: "Enforces on-chain dispute authority across 11 Platform Resolver wallets plus scoped Special Resolver partner wallets.",
  },
  {
    name: "EscrowDeal (V2 Implementation)",
    address: "0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351",
    etherscan: "https://etherscan.io/address/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351#code",
    sourcify: "https://repo.sourcify.dev/1/0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351",
    source: `${GITHUB_REPO}/blob/main/contracts/contracts/EscrowDeal.sol`,
    summary: "Per-trade non-custodial escrow contract with zero-gas seller fulfilment, buyer release, cancellation, and automatic 50/50 partner fee split.",
  },
];

const FAQ_ITEMS = [
  {
    q: "How safe is a trade on 2Pescrow?",
    a: "Every trade deploys its own isolated, non-custodial Ethereum smart contract (EscrowDeal V2) through EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015). The buyer deposits USDT or USDC directly from their own wallet into that contract. 2Pescrow never holds user funds, private keys, or seed phrases in company custody.",
  },
  {
    q: "Where can I verify 2Pescrow's smart contracts and open-source code?",
    a: "2Pescrow is open-source under the MIT License at github.com/ochristianlove/2pescrow. All three live Ethereum Mainnet V2 contracts are publicly verifiable on Etherscan and Sourcify (exact_match): EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015), ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E), and EscrowDeal V2 Implementation (0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351).",
  },
  {
    q: "How does 2Pescrow's dispute team and ResolverRouter architecture operate?",
    a: "Dispute authority is enforced on-chain by ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E) using a transparent two-tier model. Tier 1 is a pool of 11 authorized Platform Resolver wallets for general platform disputes. Tier 2 consists of independent Special Resolver partners—such as established escrow providers, OTC desks, and licensed escrow lawyers—whose dedicated wallet is scoped on-chain strictly to their own referred clients' trades. Resolvers can only execute two contract-enforced outcomes: refund 100% of the escrow principal to the buyer, or release 90% to the seller with the 10% protocol fee.",
  },
  {
    q: "What are Special Resolvers on 2Pescrow?",
    a: "Special Resolvers are independent escrow operators, OTC desks, and escrow lawyers who run their own non-custodial escrow practice on top of 2Pescrow's Ethereum smart contracts. Each partner registers a dedicated resolver wallet on ResolverRouter, brings clients through their partner link, holds exclusive dispute authority over their own clients' cases, and receives an automatic 50/50 on-chain split of the 10% protocol fee on every completed trade.",
  },
  {
    q: "How are the funds protected?",
    a: "The smart contract is the lock. The seller cannot take the payment early, and 2Pescrow cannot withdraw escrowed funds into a company wallet. Normal release happens only when the buyer approves delivery on-chain. If a dispute is opened, only an authorized wallet on ResolverRouter can finalize the ruling as either a buyer refund or a seller payout with the protocol fee.",
  },
  {
    q: "What happens if a dispute cannot be settled?",
    a: "The tokens stay locked inside the per-trade smart contract. They are never swept to 2Pescrow. Either the dispute opener or an authorized ResolverRouter wallet can withdraw the dispute and return the trade to its prior active state.",
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function contractsListHtml() {
  return `<section aria-label="Verified Ethereum Mainnet Smart Contracts">
  <h2>Verified Ethereum Mainnet Smart Contracts (V2)</h2>
  <p>Open-source under the <a href="${GITHUB_LICENSE}">MIT License</a> at <a href="${GITHUB_REPO}">github.com/ochristianlove/2pescrow</a>.</p>
  <ul>
    ${CONTRACTS.map(
      (c) =>
        `<li><strong>${escapeHtml(c.name)}</strong>: <code>${c.address}</code> — ${escapeHtml(c.summary)} (<a href="${c.etherscan}">Etherscan</a> · <a href="${c.sourcify}">Sourcify</a> · <a href="${c.source}">GitHub Source</a>)</li>`,
    ).join("\n    ")}
    <li><strong>Legacy EscrowFactory (V1)</strong>: <code>0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9</code> — Preserved for backward compatibility with earlier V1 trades (<a href="https://etherscan.io/address/0x08Be929Ac784E8aEe20403c4F5bbEE2668e183c9">Etherscan</a>)</li>
  </ul>
</section>`;
}

function navFooterHtml() {
  return `<nav aria-label="Primary">
  <a href="/">Home</a> · <a href="/faq">FAQ &amp; Security</a> · <a href="/special-resolvers">Special Resolvers</a> · <a href="/referrals">Referrals</a> · <a href="/blog">Blog</a> · <a href="/help">Help</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="${GITHUB_REPO}">GitHub (MIT)</a> · <a href="https://x.com/2Pescrow">X</a> · <a href="https://www.linkedin.com/company/2pescrow">LinkedIn</a> · <a href="https://www.instagram.com/2pescrow/">Instagram</a> · <a href="https://www.tiktok.com/@2pescrow">TikTok</a>
</nav>`;
}

function buildSchema(route) {
  const sameAs = [
    GITHUB_REPO,
    "https://x.com/2Pescrow",
    "https://www.linkedin.com/company/2pescrow",
    "https://www.instagram.com/2pescrow/",
    "https://www.tiktok.com/@2pescrow",
    ...CONTRACTS.map((c) => c.etherscan),
    ...CONTRACTS.map((c) => c.sourcify),
  ];
  const graph = [
    {
      "@type": "Organization",
      "@id": `${SITE_ORIGIN}/#organization`,
      name: "2Pescrow",
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/brand/logo.png`,
      description:
        "Open-source, non-custodial peer-to-peer escrow protocol on Ethereum Mainnet for ERC-20 USDT and USDC, governed by a two-tier ResolverRouter (11 Platform Resolvers plus scoped Special Resolver partners).",
      sameAs,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_ORIGIN}/#website`,
      name: "2Pescrow",
      url: SITE_ORIGIN,
      publisher: { "@id": `${SITE_ORIGIN}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_ORIGIN}/#software`,
      name: "2Pescrow",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web, iOS, Android",
      url: SITE_ORIGIN,
      description: route.description,
      license: GITHUB_LICENSE,
      codeRepository: GITHUB_REPO,
      publisher: { "@id": `${SITE_ORIGIN}/#organization` },
    },
  ];
  if (route.includeFaqSchema) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${SITE_ORIGIN}${route.canonicalPath}#faq`,
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

const ROUTES = [
  {
    outFile: "index.html",
    canonicalPath: "/",
    title: "2Pescrow — Open-Source Non-Custodial P2P Escrow on Ethereum",
    description:
      "Non-custodial, MIT open-source peer-to-peer escrow on Ethereum for ERC-20 USDT and USDC. Verified EscrowFactory, EscrowDeal V2, and 11-wallet ResolverRouter smart contracts.",
    includeFaqSchema: true,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow — Open-Source Non-Custodial P2P Escrow on Ethereum</h1>
  <p>Pay a stranger without handing them the money. Open a trade, share a short code, and lock ERC-20 USDT or USDC in an isolated Ethereum smart contract until delivery is accepted. 2Pescrow never holds user funds, private keys, or seed phrases.</p>
  <h2>Two-Tier On-Chain Dispute Governance (ResolverRouter)</h2>
  <p>Disputes are governed on-chain by ResolverRouter (<code>0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E</code>): Tier 1 is a pool of 11 authorized Platform Resolver wallets for general disputes. Tier 2 allows established escrow providers, OTC desks, and licensed escrow lawyers (Special Resolvers) to operate on 2Pescrow's non-custodial rails, exclusively governing their own clients' disputes and earning an automatic 50/50 on-chain split of the 10% protocol fee.</p>
  ${contractsListHtml()}
  <section aria-label="Frequently Asked Questions">
    <h2>Frequently Asked Questions</h2>
    ${FAQ_ITEMS.map((item) => `<h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p>`).join("\n    ")}
  </section>
</main>`,
  },
  {
    outFile: "faq/index.html",
    canonicalPath: "/faq",
    title: "FAQ, Security & Verified Smart Contracts — 2Pescrow",
    description:
      "How 2Pescrow's non-custodial Ethereum smart contracts work, 11-wallet ResolverRouter two-tier dispute governance, verified Etherscan/Sourcify addresses, and MIT open-source repository.",
    includeFaqSchema: true,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow FAQ, Security &amp; Verified Architecture</h1>
  <p>Plain answers about how 2Pescrow's non-custodial smart contracts work, how our 11-wallet ResolverRouter dispute architecture operates, and where to verify our MIT open-source code on-chain.</p>
  ${FAQ_ITEMS.map((item) => `<h2>${escapeHtml(item.q)}</h2><p>${escapeHtml(item.a)}</p>`).join("\n  ")}
  ${contractsListHtml()}
</main>`,
  },
  {
    outFile: "special-resolvers/index.html",
    canonicalPath: "/special-resolvers",
    title: "Special Resolvers Partner Program (50% On-Chain Fee Share) — 2Pescrow",
    description:
      "Run your own non-custodial escrow practice on 2Pescrow. Built for escrow lawyers, OTC desks, and escrow operators with dedicated ResolverRouter wallets and automatic 50/50 on-chain fee splits.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>Run your own escrow service on 2Pescrow. Keep 50% of every fee.</h1>
  <p>Built for established escrow providers, OTC desks, and licensed escrow lawyers. Register a dedicated Ethereum resolver wallet on 2Pescrow's two-tier ResolverRouter smart contract (<code>0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E</code>), onboard clients through your partner link, hold exclusive on-chain dispute authority over your own clients' trades, and receive an automatic 50/50 split of the 10% protocol fee directly in USDT or USDC on every completed trade.</p>
  ${contractsListHtml()}
</main>`,
  },
  {
    outFile: "partners/index.html",
    canonicalPath: "/special-resolvers",
    title: "Special Resolvers Partner Program (50% On-Chain Fee Share) — 2Pescrow",
    description:
      "Run your own non-custodial escrow practice on 2Pescrow with a dedicated ResolverRouter wallet and automatic 50/50 on-chain fee splits.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Special Resolvers Partner Program</h1>
  <p>See <a href="/special-resolvers">Special Resolvers</a> for partner eligibility, 50% automatic on-chain revenue share, and verified Ethereum Mainnet contracts.</p>
  ${contractsListHtml()}
</main>`,
  },
  {
    outFile: "referrals/index.html",
    canonicalPath: "/referrals",
    title: "Referral Program — 2Pescrow",
    description: "Share your 2Pescrow link and earn 2% of protocol fees on completed standard trades.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Referral Program</h1>
  <p>Earn 2% of the protocol fee whenever traders you refer complete standard non-custodial escrow trades on 2Pescrow. Established escrow providers and lawyers can apply for the <a href="/special-resolvers">Special Resolvers</a> 50% on-chain revenue-share tier.</p>
</main>`,
  },
  {
    outFile: "blog/index.html",
    canonicalPath: "/blog",
    title: "Field Notes & Technical Updates — 2Pescrow",
    description: "Engineering notes, release updates, and guides on non-custodial Ethereum P2P escrow from the 2Pescrow team.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Field Notes</h1>
  <p>Technical updates and guides on non-custodial Ethereum P2P escrow, smart contract verification, and two-tier ResolverRouter dispute governance.</p>
  ${contractsListHtml()}
</main>`,
  },
  {
    outFile: "help/index.html",
    canonicalPath: "/help",
    title: "Help & Support — 2Pescrow",
    description: "Contact the 2Pescrow team directly for trade, dispute, or partner questions.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Help &amp; Support</h1>
  <p>Contact the 2Pescrow team directly for trade, dispute, security, or Special Resolver partner inquiries. Review our <a href="/faq">FAQ &amp; Verified Contracts</a> or inspect our <a href="${GITHUB_REPO}">MIT open-source GitHub repository</a>.</p>
</main>`,
  },
  {
    outFile: "terms/index.html",
    canonicalPath: "/terms",
    title: "Terms of Service — 2Pescrow",
    description: "Terms of Service for 2Pescrow's non-custodial Web3 peer-to-peer escrow protocol interface.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Terms of Service</h1>
  <p>2Pescrow provides a non-custodial peer-to-peer trade coordination interface for published Ethereum escrow smart contracts. 2Pescrow is not a bank or custodial intermediary and never holds private keys or escrowed tokens.</p>
</main>`,
  },
  {
    outFile: "privacy/index.html",
    canonicalPath: "/privacy",
    title: "Privacy Policy — 2Pescrow",
    description: "Privacy Policy explaining off-chain trade room data and public Ethereum smart contract data on 2Pescrow.",
    includeFaqSchema: false,
    bodyHtml: `<main style="background:#071018;color:#e8f4f2;font-family:Manrope,system-ui,sans-serif;max-width:960px;margin:0 auto;padding:2rem 1.25rem;line-height:1.6">
  ${navFooterHtml()}
  <h1>2Pescrow Privacy Policy</h1>
  <p>2Pescrow interfaces with a non-custodial Ethereum smart contract protocol. Email addresses, trade chat, and uploaded evidence are kept off-chain; wallet addresses and token transfers are public on Ethereum by design. 2Pescrow never collects private keys or seed phrases.</p>
</main>`,
  },
];

const template = fs.readFileSync(baseIndexPath, "utf8");

function renderRouteHtml(route) {
  const canonicalUrl = `${SITE_ORIGIN}${route.canonicalPath === "/" ? "/" : route.canonicalPath}`;
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`,
  );
  html = html.replace(
    /<script id="2pescrow-schema" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="2pescrow-schema" type="application/ld+json">${buildSchema(route)}</script>`,
  );
  html = html.replace(
    /<div id="root">[\s\S]*?<\/div>(?:\s*<noscript>[\s\S]*?<\/noscript>)?/i,
    `<div id="root"></div>\n    <noscript>${route.bodyHtml}</noscript>`,
  );
  return html;
}

for (const route of ROUTES) {
  const targetPath = path.join(distDir, route.outFile);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, renderRouteHtml(route), "utf8");
}

console.log(`Prerendered SEO HTML for ${ROUTES.length} public routes in ${distDir}.`);
