# Grocery Khata

Premium personal grocery list, monthly expense tracker, budget planner, recurring bill manager, and export center built with React, TypeScript, Vite, IndexedDB, Firebase, PDF, and Excel-compatible workbook exports.

## What Is Included

- Animated splash and welcome access flow.
- Guest mode with IndexedDB-backed local persistence.
- Optional Firebase email/password, Google sign-in, password reset, guest-to-cloud merge choices, and manual cloud sync.
- Home dashboard with monthly cards, progress bars, donut/line charts, insights, recent expenses, grocery preview, and recurring bills.
- Grocery lists with create, duplicate, archive, delete, item totals, purchased/pending state, favorites, duplicate warnings, export, print, and grocery-to-expense conversion.
- Expense tracker with budgets, category limits, recurring bills, receipt image preview, filters, duplicate warnings, and paid/unpaid states.
- Reports with analytics, PDF exports, styled multi-sheet workbook export, print support, and share support.
- Settings for profile, theme, motion, regional preferences, categories, payment methods, backups, imports, sync, and reset.
- Notifications, global search, quick add command modal, confirmations, empty states, offline strip, skeleton shimmer, and reduced-motion support.
- GitHub Pages workflow, Firebase rules, environment example, and static-hosting-safe hash navigation.

## Local Development

```bash
npm install
npm run dev
```

Open the URL printed by Vite. Guest mode works immediately.

## Quality Checks

```bash
npm run lint
npm run build
npm audit
```

`npm run build` runs TypeScript and creates the static `dist/` output.

## Firebase Setup

1. Create a Firebase web app.
2. Enable Authentication providers: Email/Password and Google.
3. Create Cloud Firestore and Cloud Storage.
4. Copy `.env.example` to `.env`.
5. Fill in the `VITE_FIREBASE_*` values.
6. Deploy or test the included `firestore.rules` and `storage.rules`.
7. Add your local and GitHub Pages domains to Firebase Authentication authorized domains.

Firebase web config is not a server secret, but never commit service-account keys, admin SDK credentials, real receipts, or personal backups.

## GitHub Pages Deployment

The workflow at `.github/workflows/deploy.yml` builds the app and deploys `dist/` with the official Pages artifact/deployment actions.

In GitHub repository settings, set Pages source to **GitHub Actions**. The Vite config automatically uses the repository name as the production base path when the workflow runs.

## Backup And Import

Use **Settings -> Backup** to download a JSON backup. Import merges by latest record timestamps to avoid silent local data loss.

## License

MIT. See `LICENSE`.
