# Vouchcart

[Vouchcart](https://vouchcart.in) is a storefront for smartphones, digital gift cards and utility services. Visitors can browse the catalogue, estimate bulk gift card orders and submit enquiries.

The site uses Astro, React, TypeScript and Tailwind CSS. Astro generates static pages and serves the enquiry API through the Vercel adapter.

## Run locally

Use Node.js **22.23.4 or later** and npm. From the directory containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro, usually [localhost:4321](http://localhost:4321). You can browse the catalogue without configuring external services.

## Update the site

| To change | Start here |
| --- | --- |
| Business details and contact information | [business.json](src/data/business.json) |
| Smartphone listings and brands | [phones.json](src/data/phones.json) and [mobileBrands.json](src/data/mobileBrands.json) |
| Gift cards and categories | [giftCards.json](src/data/giftCards.json) and [giftCardCategories.json](src/data/giftCardCategories.json) |
| Utility services | [services.json](src/data/services.json) |
| Catalogue logic | [catalog.ts](src/data/catalog.ts) |
| Routes and page content | [src/pages](src/pages/) |
| Shared components and interactive features | [src/components](src/components/) and [src/islands](src/islands/) |
| Styles and animation guidance | [src/styles](src/styles/) and [MOTION.md](MOTION.md) |

## Configure enquiry delivery

**Configure and test at least one delivery method before going live.** The [enquiry endpoint](src/pages/api/enquiries.ts) can return a reference number without saving or forwarding the enquiry. It has no database and ignores webhook delivery errors.

Copy the [environment template](.env.example) if you do not already have a local configuration.

```sh
cp -n .env.example .env
```

The handler reads `process.env`. To load the file into the development process, restart the server with

```sh
node --env-file=.env ./node_modules/.bin/astro dev
```

- For email, set `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS`. The port defaults to 587. Set `SMTP_PORT` and `SMTP_SECURE` according to your provider. Only `true` enables TLS from the start of the connection.
- Set `SMTP_FROM` to override the sender and `NOTIFY_EMAIL` to override the recipient. They default to the SMTP user and the email in `business.json`, respectively.
- For Google Apps Script, set `GOOGLE_SCRIPT_WEBHOOK_URL` to a deployed endpoint that accepts JSON POST requests.

Keep credentials in the ignored `.env` file or the hosting environment.

### Test an enquiry

With the development server running, send a sample request from a second terminal. This triggers any configured integrations.

```sh
curl -i http://localhost:4321/api/enquiries \
  -H 'Content-Type: application/json' \
  -d '{"customerName":"Test Customer","customerPhone":"0000000000","type":"general"}'
```

Expect HTTP 201 and a reference number. Confirm receipt in the destination inbox or webhook logs. A name shorter than two characters or a phone number with fewer or more than ten digits returns HTTP 400.

## Build and deploy

- `npm run check` runs Astro diagnostics. Astro may prompt you to install `@astrojs/check`.
- `npm run build` generates the production build. Back up [dist/vouchcart-dist.zip](dist/vouchcart-dist.zip) first if you need it. Astro can clear the output directory during a build.
- `npm run preview` starts a local preview of the build where supported by the adapter.

For Vercel, use the directory containing [astro.config.mjs](astro.config.mjs) as the project root. Set the delivery variables in the project settings, deploy and repeat the enquiry test against the deployed URL. Static file hosting alone cannot run `POST /api/enquiries`.
