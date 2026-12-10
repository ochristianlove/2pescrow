import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Link } from "../lib/router";
import { useLanguage } from "../lib/language";
import {
  GITHUB_LICENSE_URL,
  GITHUB_REPO_URL,
  LEGACY_V1_FACTORY,
  VERIFIED_MAINNET_CONTRACTS,
} from "../lib/verifiedContracts";
import "./FaqPage.css";

export type FaqItem = { id: string; question: string; answer: string };

export const FALLBACK_FAQ: FaqItem[] = [
  {
    id: "safety-trade",
    question: "How safe is a trade on 2Pescrow?",
    answer:
      "Every trade deploys its own isolated, non-custodial Ethereum smart contract (EscrowDeal V2) through EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015). The buyer deposits USDT or USDC directly from their own wallet into that contract. 2Pescrow never holds user funds, private keys, or seed phrases in company custody.",
  },
  {
    id: "verified-contracts",
    question: "Where can I verify 2Pescrow's smart contracts and open-source code?",
    answer:
      "2Pescrow is open-source under the MIT License at github.com/ochristianlove/2pescrow. All three live Ethereum Mainnet V2 contracts are publicly verifiable on Etherscan and Sourcify (exact_match): EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015), ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E), and EscrowDeal V2 Implementation (0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351).",
  },
  {
    id: "resolver-architecture",
    question: "How does 2Pescrow's dispute team and ResolverRouter architecture operate?",
    answer:
      "Dispute authority is enforced on-chain by ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E) using a transparent two-tier model. Tier 1 is a pool of 11 authorized Platform Resolver wallets for general platform disputes. Tier 2 consists of independent Special Resolver partners—such as established escrow providers, OTC desks, and licensed escrow lawyers—whose dedicated wallet is scoped on-chain strictly to their own referred clients' trades. Resolvers can only execute two contract-enforced outcomes: refund 100% of the escrow principal to the buyer, or release 90% to the seller with the 10% protocol fee.",
  },
  {
    id: "safety-funds",
    question: "How are the funds protected?",
    answer:
      "The smart contract is the lock. The seller cannot take the payment early, and 2Pescrow cannot withdraw escrowed funds into a company wallet. Normal release happens only when the buyer approves delivery on-chain. If a dispute is opened, only an authorized wallet on ResolverRouter (one of the 11 Platform Resolvers, or the trade's assigned Special Resolver partner) can finalize the ruling, and only as a refund to the buyer or a payout to the seller with the protocol fee.",
  },
  {
    id: "special-resolvers",
    question: "What are Special Resolvers on 2Pescrow?",
    answer:
      "Special Resolvers are independent escrow operators, OTC desks, and escrow lawyers who run their own non-custodial escrow practice on top of 2Pescrow's Ethereum smart contracts. Each partner registers a dedicated resolver wallet on ResolverRouter, brings clients through their partner link, holds exclusive dispute authority over their own clients' cases (with zero access to general platform cases), and receives an automatic 50/50 on-chain split of the 10% protocol fee on every completed trade.",
  },
  {
    id: "safety-unsettled",
    question: "What happens if a dispute cannot be settled?",
    answer:
      "The tokens stay locked inside the per-trade smart contract. They are never swept to 2Pescrow. Either the party who opened the dispute or an authorized ResolverRouter wallet can withdraw the dispute and return the trade to its prior active state. Nothing leaves the contract until a final on-chain transaction confirms.",
  },
  {
    id: "safety-privacy",
    question: "Is my personal information kept private?",
    answer:
      "Your email, trade chat, and uploaded delivery evidence are stored off-chain by 2Pescrow—they are never written to the blockchain. Only the two trade parties (and the assigned dispute resolver if a dispute is opened) can view the chat and evidence. Public wallet addresses and token transfers are public on Ethereum by design. 2Pescrow never asks for your private key or seed phrase.",
  },
  {
    id: "safety-spend",
    question: "Can the other person spend the escrow?",
    answer:
      "No. Neither the seller nor 2Pescrow receives the tokens at funding time. Funds remain locked inside the trade's EscrowDeal smart contract until the buyer executes approveRelease or an authorized ResolverRouter wallet executes resolveDispute on-chain.",
  },
  {
    id: "safety-silence",
    question: "What if the other person stops responding?",
    answer:
      "Open a dispute directly from the trade room. The payment stays locked on-chain while the assigned Platform Resolver team or your trade's Special Resolver reviews the chat and uploaded evidence. A final ruling settles the outcome directly on-chain, or the dispute can be withdrawn if both sides agree to resume.",
  },
  {
    id: "referrer",
    question: "What does a referrer earn?",
    answer:
      "Share your referral link. When someone you referred completes a standard trade, you earn 2% of the platform fee on that trade. The platform fee is 10% of the trade plus $1 to open it. Cash-out starts at $20. (Special Resolver partner accounts earn an automatic 50/50 on-chain fee split instead of manual referral commissions.)",
  },
  {
    id: "agent",
    question: "What does a dispute agent earn?",
    answer:
      "An admin approves platform dispute agents before they handle cases. Commission starts after you opt in from your account with your name and payout wallet. The default rate is 0.5% of the platform fee on a finalized on-chain dispute, with cash-out available after 5 finalized cases and at least $20 earned.",
  },
  {
    id: "withheld",
    question: "When is agent commission withheld?",
    answer:
      "During the first 7 days after opting in, finished cases are not paid. You also earn nothing on a trade where you are the buyer or seller. Recommendations or provisional rulings do not pay—only finalized on-chain dispute settlements qualify.",
  },
  {
    id: "stack",
    question: "Can an agent also use the referral program?",
    answer:
      "Yes. Standard referral earnings and platform dispute agent commissions are tracked separately and stack. Special Resolver partners operate on a separate automatic 50/50 on-chain fee split instead of manual referral payouts.",
  },
];

export function FaqPage() {
  const { t } = useLanguage();
  const [faqs, setFaqs] = useState<FaqItem[]>(FALLBACK_FAQ);

  useEffect(() => {
    let cancelled = false;
    api<FaqItem[]>("/v1/faq")
      .then((rows) => {
        if (!cancelled && rows.length > 0) setFaqs(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="page faq-page">
      <h1>{t("FAQ")}</h1>
      <p className="muted">
        {t(
          "Plain answers about how 2Pescrow's non-custodial smart contracts work, how our 11-wallet ResolverRouter dispute architecture operates, and where to verify our open-source code on-chain.",
        )}
      </p>

      <div className="faq-list">
        {faqs.map((entry) => (
          <details key={entry.id} open={entry.id === "safety-trade" || entry.id === "verified-contracts" || entry.id === "resolver-architecture"}>
            <summary>{t(entry.question)}</summary>
            <p>{t(entry.answer)}</p>
          </details>
        ))}
      </div>

      <section className="faq-proof-card" aria-labelledby="faq-proof-title">
        <p className="eyebrow">{t("Technical Proof · Ethereum Mainnet")}</p>
        <h2 id="faq-proof-title">{t("Verified Smart Contracts & Open-Source Repository")}</h2>
        <p className="muted">
          {t(
            "All 2Pescrow V2 contracts are published under the MIT License and verified on Sourcify (exact_match) and Etherscan. General disputes are governed by 11 authorized Platform Resolver wallets on ResolverRouter; Special Resolver partners are scoped on-chain exclusively to their own referred clients.",
          )}
        </p>
        <ul className="faq-contract-list">
          {VERIFIED_MAINNET_CONTRACTS.map((contract) => (
            <li key={contract.id}>
              <div>
                <strong>{contract.name}</strong> <span className="muted">({t(contract.version)})</span>
              </div>
              <code className="mono">{contract.address}</code>
              <div className="faq-contract-links">
                <a href={contract.etherscanUrl} target="_blank" rel="noreferrer">
                  Etherscan
                </a>
                {contract.sourcifyUrl && (
                  <a href={contract.sourcifyUrl} target="_blank" rel="noreferrer">
                    Sourcify
                  </a>
                )}
                <a href={contract.sourceUrl} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              </div>
            </li>
          ))}
          <li>
            <div>
              <strong>{t(LEGACY_V1_FACTORY.name)}</strong>{" "}
              <span className="muted">({t("Legacy V1 backward compatibility")})</span>
            </div>
            <code className="mono">{LEGACY_V1_FACTORY.address}</code>
            <div className="faq-contract-links">
              <a href={LEGACY_V1_FACTORY.etherscanUrl} target="_blank" rel="noreferrer">
                Etherscan
              </a>
            </div>
          </li>
        </ul>
        <p className="faq-more">
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
            {t("GitHub Repository (MIT)")}
          </a>
          {" · "}
          <a href={GITHUB_LICENSE_URL} target="_blank" rel="noreferrer">
            {t("MIT License")}
          </a>
          {" · "}
          <Link to="/special-resolvers">{t("Special Resolvers")}</Link>
          {" · "}
          <Link to="/terms">{t("Terms")}</Link>
          {" · "}
          <Link to="/privacy">{t("Privacy")}</Link>
        </p>
      </section>
    </div>
  );
}
