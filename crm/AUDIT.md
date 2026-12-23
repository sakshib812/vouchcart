# Vouchcart CRM · Reference audit

Reviewed on 15 December 2026. [GiftCard CRM — B2B Ordering Preview](https://giftcard-client-cove.lovable.app/) was inspected in Chrome using the visible admin and buyer navigation at 1360 × 850 and selected mobile layouts at 390 × 844. The preview keeps different screens on the same URL. The screen names below identify where to reproduce each observation.

## Recommendation

Keep the clear distinction between staff and buyer workspaces and the visible wholesale price calculation. Start staff on a short queue of actionable exceptions. Use one client record across both product lines. Tie each price, stock count and minimum quantity to a specific sellable variant.

This was a public UI and workflow review. No orders were submitted to the reference, no invitations were sent and no bank connections were attempted. The preview cannot establish how a live backend handles permission checks, stock contention, delivery, refunds, privacy or settlement. Sample discrepancies below concern the displayed UI. They do not establish actual accounting errors.

## Highest priority findings

| Priority | Reproduction and impact | Vouchcart decision |
| --- | --- | --- |
| High | From the dashboard choose New order. The preview switches to a specific buyer account. A salesperson could miss whose order they are entering. | Staff select the client and variant in their own form. The buyer preview locks the client and variant during order entry. |
| High | In Client portal, choose Food & Dining. Only Swiggy and Zomato remain in the catalogue, yet Amazon remains in the order panel. A buyer could submit a different product than the ones shown. | Start each preview order from the selected variant. Close the form before switching products. |
| High | Compare Amazon across Products, MOQ & Pricing and the buyer panel. The range starts at ₹100, while the price shown is ₹10. There is no explicit denomination in the calculation. At 1,000 units, ₹10,000 less 2% correctly gives ₹9,800, but the value being bought is ambiguous. | Display a denomination or phone configuration alongside unit price, quantity, discount and payable amount. |
| High | Compare GC-10458 in admin Orders and client Orders. Admin shows 5,000 units at ₹50,000. The buyer sees 5,000 cards at ₹1,00,000. GC-10457 also differs in amount. | Use one order record for staff and client views. Preserve its quoted total when prices change. |
| Medium | Monthly top sellers show 1,860 Amazon orders, while the inventory table shows 1,420 Amazon units sold this month. Scope or units need clarification. Dashboard counts are much larger than the sample tables. | Label time windows and distinguish units from order count. Calculate all summaries from available records. |
| Medium | At 390 px, the Clients table measured 584 px. The page itself fit the screen, but the full row could not be read at once. The dashboard also places eight indicators ahead of the trend. | Use stacked labelled records on small screens and eight compact summary cards with direct links to the underlying lists. Keep detailed queues below recent orders. |
| Medium | In Wallet, View transactions led to order history, with no visible credit ledger. Some Manage and View product actions displayed a local preview notice. | Keep payment entry separate from banking. Avoid simulated money movement and controls with no working destination. |

## Screen inventory

| Reference screen | What to preserve or change |
| --- | --- |
| Dashboard | Preserve the prominent order action. Make each exception open the exact filtered list and keep reporting period visible. |
| Clients | Keep business, contact, phone and billing address. Include notes and linked order history. Require a stable client ID so similar names cannot mix records. |
| Products & Services | Brand cards are easy to scan. Use one inventory row per gift denomination or handset configuration so staff can compare prices directly. |
| Inventory | Preserve the difference between available and reserved quantities. Set reorder levels per variant. The prototype deducts reserved stock at order creation. A production stock ledger remains required. |
| MOQ & Pricing | Keep minimum quantities and explicit discounts. Reference Amazon uses 500–999, 1,000–4,999 and 5,000–9,999 bands. The prototype intentionally supports one threshold per variant. Multiple tiers need overlap checks and effective dates. |
| Orders | Separate fulfilment and payment state. Record who changed each status in production and handle partial dispatches and returns. |
| Payments | Highlight unpaid and partially paid orders. Collecting a payment in this prototype updates a cumulative amount. Production requires dated receipts, reversals and reconciliation. |
| Connected Banking | Two account summaries and a transaction list are visible. Keep bank access outside the prototype until a provider, finance permissions and matching rules are defined. |
| Reports & Analytics | Preserve order trends. Orders and rupees need separate scales. Distinguish order value from revenue received. Provide a filtered export. |
| Users & Roles | Admin, operations and finance responsibilities are visible. Production needs server-enforced permissions and a record of changes. |
| Settings | Business profile, order preferences, payment methods and team access are sensible later sections when the associated actions are implemented. |
| Client Home and Cards | Keep price and stock near the order action. Show the chosen account, exact variant, minimum and discount together. |
| Client Orders | Show the same identifiers, totals and statuses as staff see for the same account. |
| Client Wallet | Show actual credits, debits and reversals if a wallet is introduced. A payment balance and available credit mean different things. |
| Client Profile | Keep business identity and billing address visible before fulfilment. In production a signed-in buyer must only access their own organisation. |

## Before a live rollout

1. Define staff and buyer access. Put records in a shared database with server-side validation, account isolation, backups and an audit trail. Test two simultaneous reservations against the last unit.
2. For gift cards, separate face value, selling price and supplier cost. Track batches, expiry, activation, delivery and reissue. Keep redeemable codes out of browser storage, logs and exports.
3. For phones, track model, storage, RAM, colour, warehouse and individual serial or IMEI during allocation. Test returns, warranty and replacement cases.
4. Agree on taxes, invoicing, payment references, credits and cancellation approvals. Add a transaction ledger and reconcile order, receipt and settlement totals before integrating a bank.
5. Test keyboard and screen reader workflows, slow networks, failed saves, empty accounts, large catalogues, duplicate submissions and recovery. This review was not an accessibility certification or a load test.
