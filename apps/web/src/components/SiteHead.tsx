import { useEffect } from "react";
import { usePlatformSettings } from "../lib/platformSettings";
import { brandSrc, DEFAULT_FAVICON } from "../lib/brand";
import { normalizePathname, useRouter } from "../lib/router";
import { FALLBACK_FAQ } from "../pages/Faq";
import {
  GITHUB_LICENSE_URL,
  GITHUB_REPO_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_LINKEDIN_URL,
  OFFICIAL_TIKTOK_URL,
  OFFICIAL_X_URL,
  SITE_ORIGIN,
  VERIFIED_MAINNET_CONTRACTS,
} from "../lib/verifiedContracts";

const DEFAULT_TITLE = "2Pescrow — Open-Source Non-Custodial P2P Escrow on Ethereum";
const DEFAULT_DESCRIPTION =
  "Non-custodial, MIT open-source peer-to-peer escrow on Ethereum for ERC-20 USDT and USDC. Verified EscrowFactory, EscrowDeal V2, and 11-wallet ResolverRouter smart contracts.";

type RouteMeta = {
  title: string;
  description: string;
  canonicalPath: string;
  includeFaqSchema?: boolean;
};

function metaForPath(path: string, siteTitle?: string | null, siteDesc?: string | null): RouteMeta {
  const baseBrand = siteTitle?.trim() || "2Pescrow";
  if (path === "/") {
    return {
      title: siteTitle?.trim() || DEFAULT_TITLE,
      description: siteDesc?.trim() || DEFAULT_DESCRIPTION,
      canonicalPath: "/",
      includeFaqSchema: true,
    };
  }
  if (path === "/faq") {
    return {
      title: `FAQ, Security & Verified Smart Contracts — ${baseBrand}`,
      description:
        "How 2Pescrow's non-custodial Ethereum smart contracts work, 11-wallet ResolverRouter two-tier dispute governance, verified Etherscan/Sourcify addresses, and MIT open-source repository.",
      canonicalPath: "/faq",
      includeFaqSchema: true,
    };
  }
  if (path === "/special-resolvers" || path === "/partners") {
    return {
      title: `Special Resolvers Partner Program (50% On-Chain Fee Share) — ${baseBrand}`,
      description:
        "Run your own non-custodial escrow practice on 2Pescrow. Built for escrow lawyers, OTC desks, and escrow operators with dedicated ResolverRouter wallets and automatic 50/50 on-chain fee splits.",
      canonicalPath: "/special-resolvers",
    };
  }
  if (path === "/referrals") {
    return {
      title: `Referral Program — ${baseBrand}`,
      description: "Share your 2Pescrow link and earn 2% of protocol fees on completed standard trades.",
      canonicalPath: "/referrals",
    };
  }
  if (path === "/blog" || path.startsWith("/blog/")) {
    return {
      title: `Field Notes & Technical Updates — ${baseBrand}`,
      description: "Engineering notes, release updates, and guides on non-custodial Ethereum P2P escrow from the 2Pescrow team.",
      canonicalPath: path,
    };
  }
  if (path === "/help") {
    return {
      title: `Help & Support — ${baseBrand}`,
      description: "Contact the 2Pescrow team directly for trade, dispute, or partner questions.",
      canonicalPath: "/help",
    };
  }
  if (path === "/terms") {
    return {
      title: `Terms of Service — ${baseBrand}`,
      description: "Terms of Service for 2Pescrow's non-custodial Web3 peer-to-peer escrow protocol interface.",
      canonicalPath: "/terms",
    };
  }
  if (path === "/privacy") {
    return {
      title: `Privacy Policy — ${baseBrand}`,
      description: "Privacy Policy explaining off-chain trade room data and public Ethereum smart contract data on 2Pescrow.",
      canonicalPath: "/privacy",
    };
  }
  if (path === "/trades") {
    return {
      title: `Public Escrow Ledger — ${baseBrand}`,
      description: "Browse recent on-chain P2P escrow trades settled through 2Pescrow's Ethereum smart contracts.",
      canonicalPath: "/trades",
    };
  }
  return {
    title: siteTitle?.trim() || DEFAULT_TITLE,
    description: siteDesc?.trim() || DEFAULT_DESCRIPTION,
    canonicalPath: path,
  };
}

function isRealProfileUrl(url: string | null | undefined, bareHosts: string[]): url is string {
  const trimmed = url?.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const normalized = `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`.toLowerCase();
    return !bareHosts.includes(normalized);
  } catch {
    return false;
  }
}

export function SiteHead() {
  const { settings } = usePlatformSettings();
  const { path: rawPath } = useRouter();
  const path = normalizePathname(rawPath);

  useEffect(() => {
    const routeMeta = metaForPath(path, settings?.siteTitle, settings?.metaDescription);
    const canonicalUrl = `${SITE_ORIGIN}${routeMeta.canonicalPath === "/" ? "/" : routeMeta.canonicalPath}`;
    const ogImage = `${SITE_ORIGIN}/brand/logo.png`;

    document.title = routeMeta.title;

    const setMeta = (attr: "name" | "property", key: string, content: string | undefined | null) => {
      if (!content?.trim()) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content.trim();
    };

    setMeta("name", "description", routeMeta.description);
    setMeta(
      "name",
      "keywords",
      settings?.metaKeywords ||
        "2Pescrow, non-custodial P2P escrow, Ethereum smart contract escrow, USDT escrow, USDC escrow, ResolverRouter, EscrowDeal V2, open source crypto escrow",
    );
    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "2Pescrow");
    setMeta("property", "og:title", routeMeta.title);
    setMeta("property", "og:description", routeMeta.description);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", ogImage);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", routeMeta.title);
    setMeta("name", "twitter:description", routeMeta.description);
    setMeta("name", "twitter:image", ogImage);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const icon = brandSrc(settings?.siteFaviconUrl, DEFAULT_FAVICON);
    for (const rel of ["icon", "apple-touch-icon"]) {
      let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = icon;
      if (rel === "icon") link.type = "image/png";
    }

    const sameAs: string[] = [
      GITHUB_REPO_URL,
      OFFICIAL_X_URL,
      OFFICIAL_LINKEDIN_URL,
      OFFICIAL_INSTAGRAM_URL,
      OFFICIAL_TIKTOK_URL,
      ...VERIFIED_MAINNET_CONTRACTS.map((c) => c.etherscanUrl),
      ...VERIFIED_MAINNET_CONTRACTS.filter((c) => c.sourcifyUrl).map((c) => c.sourcifyUrl as string),
    ];
    const bareHosts = ["https://x.com", "https://twitter.com", "https://t.me", "https://discord.com", "https://discord.gg"];
    for (const candidate of [settings?.xUrl, settings?.telegramUrl, settings?.discordUrl]) {
      if (isRealProfileUrl(candidate, bareHosts) && !sameAs.includes(candidate)) {
        sameAs.push(candidate);
      }
    }

    const graph: Record<string, unknown>[] = [
      {
        "@type": "Organization",
        "@id": `${SITE_ORIGIN}/#organization`,
        name: "2Pescrow",
        url: SITE_ORIGIN,
        logo: ogImage,
        description: DEFAULT_DESCRIPTION,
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
        description: DEFAULT_DESCRIPTION,
        license: GITHUB_LICENSE_URL,
        codeRepository: GITHUB_REPO_URL,
        publisher: { "@id": `${SITE_ORIGIN}/#organization` },
        offers: {
          "@type": "Offer",
          price: "1.00",
          priceCurrency: "USD",
          description: "$1 creation fee plus 10% protocol fee on completed release (split 50/50 on-chain with Special Resolver partners).",
        },
      },
    ];

    if (routeMeta.includeFaqSchema) {
      graph.push({
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: FALLBACK_FAQ.map((entry) => ({
          "@type": "Question",
          name: entry.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: entry.answer,
          },
        })),
      });
    }

    let ld = document.getElementById("2pescrow-schema") as HTMLScriptElement | null;
    if (!ld) {
      ld = document.createElement("script");
      ld.id = "2pescrow-schema";
      ld.type = "application/ld+json";
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  }, [
    path,
    settings?.siteTitle,
    settings?.metaDescription,
    settings?.metaKeywords,
    settings?.siteFaviconUrl,
    settings?.xUrl,
    settings?.telegramUrl,
    settings?.discordUrl,
  ]);

  return null;
}
