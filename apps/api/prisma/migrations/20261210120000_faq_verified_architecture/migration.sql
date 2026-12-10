-- Update public FAQ entries to document verified Ethereum Mainnet V2 contracts,
-- MIT open-source repository, and the two-tier ResolverRouter architecture
-- (11 Platform Resolver wallets + scoped Special Resolver partners).

INSERT INTO "FaqEntry" ("id", "question", "answer", "published", "sort_order", "created_at", "updated_at") VALUES
(
  'faq-safety-trade',
  'How safe is a trade on 2Pescrow?',
  'Every trade deploys its own isolated, non-custodial Ethereum smart contract (EscrowDeal V2) through EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015). The buyer deposits USDT or USDC directly from their own wallet into that contract. 2Pescrow never holds user funds, private keys, or seed phrases in company custody.',
  true,
  0,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-verified-contracts',
  'Where can I verify 2Pescrow''s smart contracts and open-source code?',
  '2Pescrow is open-source under the MIT License at github.com/ochristianlove/2pescrow. All three live Ethereum Mainnet V2 contracts are publicly verifiable on Etherscan and Sourcify (exact_match): EscrowFactory (0x8F18c320771a93D76832BbB30072c011f3e3c015), ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E), and EscrowDeal V2 Implementation (0xA0C3904Ab2fCB5AFaC8c564a00AaAef9505a8351).',
  true,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-resolver-architecture',
  'How does 2Pescrow''s dispute team and ResolverRouter architecture operate?',
  'Dispute authority is enforced on-chain by ResolverRouter (0x539627c8c809C8BdEBB3187F9462a1cD6a493C1E) using a transparent two-tier model. Tier 1 is a pool of 11 authorized Platform Resolver wallets for general platform disputes. Tier 2 consists of independent Special Resolver partners—such as established escrow providers, OTC desks, and licensed escrow lawyers—whose dedicated wallet is scoped on-chain strictly to their own referred clients'' trades. Resolvers can only execute two contract-enforced outcomes: refund 100% of the escrow principal to the buyer, or release 90% to the seller with the 10% protocol fee.',
  true,
  2,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-safety-funds',
  'How are the funds protected?',
  'The smart contract is the lock. The seller cannot take the payment early, and 2Pescrow cannot withdraw escrowed funds into a company wallet. Normal release happens only when the buyer approves delivery on-chain. If a dispute is opened, only an authorized wallet on ResolverRouter (one of the 11 Platform Resolvers, or the trade''s assigned Special Resolver partner) can finalize the ruling, and only as a refund to the buyer or a payout to the seller with the protocol fee.',
  true,
  3,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-special-resolvers',
  'What are Special Resolvers on 2Pescrow?',
  'Special Resolvers are independent escrow operators, OTC desks, and escrow lawyers who run their own non-custodial escrow practice on top of 2Pescrow''s Ethereum smart contracts. Each partner registers a dedicated resolver wallet on ResolverRouter, brings clients through their partner link, holds exclusive dispute authority over their own clients'' cases (with zero access to general platform cases), and receives an automatic 50/50 on-chain split of the 10% protocol fee on every completed trade.',
  true,
  4,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-safety-unsettled',
  'What happens if a dispute cannot be settled?',
  'The tokens stay locked inside the per-trade smart contract. They are never swept to 2Pescrow. Either the party who opened the dispute or an authorized ResolverRouter wallet can withdraw the dispute and return the trade to its prior active state. Nothing leaves the contract until a final on-chain transaction confirms.',
  true,
  5,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-safety-privacy',
  'Is my personal information kept private?',
  'Your email, trade chat, and uploaded delivery evidence are stored off-chain by 2Pescrow—they are never written to the blockchain. Only the two trade parties (and the assigned dispute resolver if a dispute is opened) can view the chat and evidence. Public wallet addresses and token transfers are public on Ethereum by design. 2Pescrow never asks for your private key or seed phrase.',
  true,
  6,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-safety-spend',
  'Can the other person spend the escrow?',
  'No. Neither the seller nor 2Pescrow receives the tokens at funding time. Funds remain locked inside the trade''s EscrowDeal smart contract until the buyer executes approveRelease or an authorized ResolverRouter wallet executes resolveDispute on-chain.',
  true,
  7,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
),
(
  'faq-safety-silence',
  'What if the other person stops responding?',
  'Open a dispute directly from the trade room. The payment stays locked on-chain while the assigned Platform Resolver team or your trade''s Special Resolver reviews the chat and uploaded evidence. A final ruling settles the outcome directly on-chain, or the dispute can be withdrawn if both sides agree to resume.',
  true,
  8,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO UPDATE SET
  "question" = EXCLUDED."question",
  "answer" = EXCLUDED."answer",
  "published" = EXCLUDED."published",
  "sort_order" = EXCLUDED."sort_order",
  "updated_at" = CURRENT_TIMESTAMP;

UPDATE "FaqEntry" SET "sort_order" = 9, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = 'faq-referrer-earn';
UPDATE "FaqEntry" SET "sort_order" = 10, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = 'faq-agent-earn';
UPDATE "FaqEntry" SET "sort_order" = 11, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = 'faq-agent-withheld';
UPDATE "FaqEntry" SET "sort_order" = 12, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = 'faq-agent-referral-stack';
