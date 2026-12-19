# Folio Pay

Folio Pay is a frontend payment gateway demo built with React, TypeScript, Vite, Zustand, and CSS. The gateway runs in the browser and simulates payment outcomes without making a charge.

[Live demo](https://sahana792.github.io/folio-pay/) · [Source repository](https://github.com/sahana792/folio-pay)

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Enter a positive amount in INR or USD, a future expiry date, and one of these test cards.

| Card | Test number | CVV |
| --- | --- | --- |
| Visa | 4242 4242 4242 4242 | Any 3 digits |
| Mastercard | 5555 5555 5555 4444 | Any 3 digits |
| Amex | 3782 8224 6310 005 | Any 4 digits |

## Payment behavior

- The form validates individual fields during entry, formats card numbers and expiry dates, and updates the masked preview and card brand.
- The mock gateway settles successful payments and declines after two seconds. It chooses success 60% of the time, decline 25% of the time, and an eight-second delay 15% of the time. The frontend aborts at six seconds and shows a timeout.
- A decline, timeout, interrupted request, or network error can be retried in the same checkout session. The original payment data and transaction UUID are reused for up to three total attempts. The history row is updated on each attempt.
- History persists in localStorage and opens in a keyboard-accessible details dialog. It stores the amount, currency, status, attempt time, attempt count, brand, last four digits, and relevant failure message. Full card numbers, security codes, expiry dates, and names stay out of localStorage.

## Quality checks and production build

```sh
npm run lint
npx tsc --noEmit
npm run test -- --run
npm run build
npm run preview
```

Vitest covers field validation, card formatting, gateway probabilities at their thresholds, simulated latencies, abort handling, duplicate protection, retry limits, UUID reuse, and history persistence.

## Deployment

The live demo uses GitHub Pages and serves the production build from the `gh-pages` branch.

Build with `npm run build` and publish the contents of `dist/` over HTTPS. On Vercel or Netlify, import the repository as a Vite project with build command `npm run build` and output directory `dist`. On Render, use a Static Site with build command `npm ci && npm run build` and publish directory `dist`. The app uses `crypto.randomUUID()`, which is available in secure contexts such as HTTPS and localhost. It requires no environment variables or backend.

## Assumptions and limitations

- The demo supports conventional 16-digit Visa and Mastercard numbers and 15-digit Amex numbers, with a Luhn checksum. Expiry remains valid through the end of its month. Amounts use a decimal point and at most two fractional digits.
- The mock gateway uses randomness on every attempt. It distinguishes browser offline and request errors from gateway declines and timeouts. The transaction UUID is an identifier for the local flow. Production idempotency would require server-side enforcement.
- A retry of the same transaction is available only in the active session. If the page closes during an attempt, the persisted history marks it interrupted when it is restored. The browser keeps history local to the current origin. When storage is unavailable, the app keeps the session's history in memory.
- Use the provided test numbers. This demo does not integrate a payment processor.

## Source layout

```text
src/
  components/   Form, preview, results, and history
  hooks/        Form state and field interaction
  services/     Abortable mock gateway
  store/        Zustand lifecycle and history persistence
  types/        Payment and transaction models
  utils/        Card formatting and payment validation
tests/          Validation and payment lifecycle tests
```
