# Vouchcart CRM

Standalone Astro prototype for managing gift cards and smartphones. Astro is the only direct dependency. The page uses native JavaScript, CSS, SVG and a locally hosted font. It runs independently of the marketing application.

## Run

From this folder, use Node 22 and run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost:4370](http://localhost:4370). Run `npm run build` for a static build and `npm run preview` to preview it.

## Try the workflows

- **Overview** shows eight linked summaries. Total clients counts the whole directory. Its secondary count shows clients with orders in the selected category. Total revenue means completed order value, regardless of payment status. Top sellers use completed value in the selected window, grouped by variant. Trends use the order creation date.
- **Clients** lets staff add businesses and manage contact details, notes and order history.
- **Inventory** manages each denomination or phone configuration. Enter available stock after reservations, a low-stock level, minimum quantity, unit price and a bulk threshold. Existing order values remain fixed when a price changes.
- **New order** reserves the selected quantity. A pending or processing order can be cancelled while unpaid. Cancellation restores stock. Completed orders can still have an outstanding balance.
- **Payments** records additional amounts against an order. It does not transfer funds. Choose an order number to update it.
- **Reports** shows order counts or completed revenue for seven days or 30 days grouped into three-day periods. Summary cards cover all dates. CSV exports reflect the current table.
- **Client preview** switches the demo customer and places sample orders in the same local dataset. It is a staff preview, with no access isolation.
- **Settings** restores the sample dataset after confirmation. Use Ctrl or Command + K for workspace search.

## Boundaries

Use fictional data only. Data is saved to the current browser and origin in localStorage. Clearing browser data removes changes. There is no shared database, authentication, payment gateway, stock synchronisation, bank connection, real voucher delivery or device serial tracking. Each order contains one variant. Storefront enquiries are separate.

Read [the reference audit](AUDIT.md) for observations and production priorities.
