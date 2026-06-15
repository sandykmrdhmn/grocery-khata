---
title: "Grocery Khata"
subtitle: "Product Requirements Document for a Premium Grocery List and Monthly Expense Tracker Website"
author: "Project Blueprint"
date: "June 4, 2026"
geometry: margin=0.72in
fontsize: 10.5pt
---

# Document Control

| Field | Value |
|---|---|
| Product Name | Grocery Khata |
| Document Type | Product Requirements Document (PRD) |
| Version | 1.0 - Approved Blueprint |
| Product Type | Personal-use responsive web application |
| Primary Development Environment | Visual Studio Code |
| Source Control | Git repository hosted on GitHub |
| Production Hosting | GitHub Pages using GitHub Actions |
| Backend Services | Firebase Authentication, Cloud Firestore, Cloud Storage |
| Main Frontend Stack | React with TypeScript and Vite |
| Document Language | English only |
| Code Included in This PRD | No |

# 1. Executive Summary

Grocery Khata is a premium personal-use website for creating category-wise grocery lists, tracking complete monthly household expenses, managing budgets, monitoring recurring bills, and exporting professional PDF and Excel reports.

The website must feel like an expensive custom-built productivity and finance product rather than a basic grocery checklist. The visual system must use rare, modern, premium typography; elegant color combinations; carefully layered surfaces; rich motion; responsive interactions; refined charts; beautiful empty states; and polished exports.

The website will be built locally in Visual Studio Code, maintained in a GitHub repository, and deployed to GitHub Pages through a repeatable GitHub Actions workflow. Firebase will provide optional login, cloud sync, database storage, and receipt-image storage while guest users can continue using the website locally without signing in.

# 2. Product Vision

Grocery Khata should make household planning feel effortless and premium. It must combine the simplicity of a grocery checklist with the clarity of a personal expense dashboard.

The product must solve five core needs:

1. Quickly create and reuse grocery lists.
2. Track category-wise household expenses every month.
3. Compare planned budgets with actual spending.
4. Export beautifully designed grocery lists and financial reports.
5. Preserve data locally and optionally sync it securely through Firebase.

# 3. Confirmed Product Decisions

| Area | Final Decision |
|---|---|
| Product Name | Grocery Khata |
| Intended User | Personal use only |
| Device Support | Mobile-first responsive website for phone, tablet, and desktop |
| Access Model | Guest mode plus optional login and cloud sync |
| Authentication | Email and password, Google sign-in, password reset |
| Backend | Firebase |
| Database | Cloud Firestore |
| File Storage | Firebase Cloud Storage for optional receipts |
| Local Storage | IndexedDB-backed guest and offline repository |
| Development Tool | Visual Studio Code |
| Version Control | Git and GitHub |
| Hosting | GitHub Pages |
| Deployment Method | GitHub Actions workflow |
| Language | English only for initial release |
| Currency Default | Indian Rupee (INR) |
| UI Priority | Best possible premium modern UI; visual quality is a primary requirement |
| Export Priority | Colorful, graphical, compact, category-wise grocery PDFs and polished financial reports |

# 4. Target User and Primary Use Cases

## 4.1 Primary User

The initial release is designed for one personal household user who wants a reliable and visually pleasing way to manage grocery planning and monthly expenses.

## 4.2 Primary Use Cases

- Prepare a weekly or monthly grocery list.
- Organize groceries category-wise.
- Mark grocery items as purchased or pending.
- Estimate grocery cost before shopping.
- Record actual grocery spending.
- Track household expenses such as rent, electricity, water, gas, internet, medical, shopping, fuel, travel, education, entertainment, EMI, and subscriptions.
- Set monthly and category-specific budgets.
- Track paid, unpaid, upcoming, and overdue bills.
- Compare current spending with previous months.
- Export visually premium PDF reports and structured Excel workbooks.
- Continue using the website offline and sync later.

# 5. Product Principles

## 5.1 Premium First

The website must never resemble a generic admin template. Every screen should feel intentionally designed.

## 5.2 Daily Use Must Stay Easy

Rich visuals must not make common actions difficult. Adding a grocery item or expense should remain fast, clear, and reachable within minimal taps.

## 5.3 Motion Must Feel Purposeful

Motion should improve clarity, provide feedback, and create visual depth. It must not feel chaotic or distracting.

## 5.4 Offline Resilience

The user must be able to add and review important data without an internet connection. Cloud synchronization should resume safely after connectivity returns.

## 5.5 Export Quality Is a Product Feature

Exported documents are not secondary utilities. Grocery PDFs, expense PDFs, and Excel workbooks must look polished and useful enough to share or print immediately.

# 6. Scope

## 6.1 In Scope for Version 1

- Responsive premium website.
- Animated splash and welcome experience.
- Guest mode.
- Optional Firebase login and cloud sync.
- Email-password authentication.
- Google sign-in.
- Password reset.
- Guest-to-cloud data merge choice.
- Grocery list management.
- Grocery item management.
- Favorites and suggestions.
- Full monthly expense tracking.
- Monthly budget planner.
- Category-wise budgets.
- Recurring bills.
- Receipt image upload and preview.
- Dashboard cards and charts.
- Reports and analytics.
- PDF export.
- Excel export.
- Print support.
- Supported-device share action.
- Notifications center.
- Global search.
- Theme, motion, category, payment, backup, import, and security settings.
- Offline indicator and sync queue.
- GitHub Pages deployment using GitHub Actions.

## 6.2 Out of Scope for Version 1

- Public multi-user community.
- Family collaboration accounts.
- Admin panel.
- Paid subscription billing.
- AI receipt extraction.
- Barcode scanning.
- Voice entry.
- WhatsApp automation.
- Native Android or iPhone application.
- Server-side rendering.
- Custom backend server.

# 7. Brand and Premium Visual System

## 7.1 Brand Personality

Grocery Khata must feel elegant, calm, modern, curated, and expensive. The product should combine a boutique household planner with a premium finance dashboard.

## 7.2 Logo Concept

The logo should combine:

- A refined grocery basket silhouette.
- A small khata notebook or checklist layer.
- Minimal grocery elements such as a leaf, bottle, grain, or vegetable shape.
- A modern icon shape that works in the splash screen, browser favicon, dashboard sidebar, and exported reports.

The logo must not look childish or overly cartoonish.

## 7.3 Recommended Premium Typography Direction

The website must not use ordinary default typography as its primary visual identity. Avoid a generic system-font-only look and avoid common template-like combinations.

Recommended premium direction:

| Usage | Recommended Typeface Direction | Purpose |
|---|---|---|
| Brand and hero headings | Instrument Serif or a similarly refined editorial display font | Distinctive, premium personality |
| Core UI and body copy | Manrope or a similarly clean modern sans-serif | High readability across mobile and desktop |
| Dashboard numbers and analytical values | Space Grotesk or a similarly structured geometric sans-serif with clear numerals | Strong data presentation |
| Exported PDF headings | Refined editorial display style | Elegant hierarchy |
| Exported PDF item rows | Compact readable modern sans-serif | Dense category-wise list layout |

The implementation must load fonts in a legally compliant way suitable for a GitHub-hosted web project. Do not add unlicensed commercial font files to the repository. The final combination must remain readable on small screens and in PDF exports.

## 7.4 Premium Color Direction

The website must avoid a basic green-and-white grocery template. The palette should feel uncommon, carefully balanced, and premium.

### Light Theme Palette

| Role | Suggested Direction |
|---|---|
| Primary | Deep forest emerald |
| Secondary | Muted sage |
| Highlight | Mineral mint |
| Luxury accent | Muted champagne gold |
| Background | Warm ivory |
| Card surface | Frosted warm white with controlled transparency |
| Main text | Rich charcoal |
| Muted text | Warm slate |
| Error | Deep muted coral-red |
| Warning | Sophisticated amber |

### Dark Theme Palette

| Role | Suggested Direction |
|---|---|
| Primary background | Obsidian green-black |
| Elevated surface | Deep moss-charcoal |
| Highlight | Soft emerald glow |
| Luxury accent | Muted antique gold |
| Main text | Warm off-white |
| Secondary text | Gentle mineral gray |
| Dividers | Low-opacity premium borders |

## 7.5 Surface and Component Style

- Frosted glass cards with controlled blur.
- Layered depth without visual clutter.
- Soft edge highlights.
- Refined shadows.
- Elegant rounded corners.
- Curated gradient lighting.
- Premium chart containers.
- Custom empty-state illustrations.
- Skeleton loaders instead of basic spinners.
- Visually strong but readable forms.
- Large touch targets on mobile.

## 7.6 Strict Visual Prohibitions

The final website must not contain:

- Flat generic cards without depth or visual hierarchy.
- Default browser-looking forms.
- Ordinary template buttons.
- Cheap gradients.
- Random bright colors.
- Excessive unused space.
- Overcrowded layouts.
- Plain black-and-white exports.
- Generic table-only PDFs.
- Common basic font combinations that make the website feel inexpensive.

# 8. Motion and Interaction System

## 8.1 Global Motion Direction

The entire website must feel alive through smooth, premium motion.

Required interactions:

- Page-level fade and slide transitions.
- Card entry animations.
- Animated counters.
- Animated chart reveal.
- Progress-bar fill motion.
- Modal scale and fade transitions.
- Smooth drawer movement.
- Button hover lift and press feedback.
- Success check animation.
- Theme-switch transition.
- Skeleton shimmer effects.
- Export progress animation.

## 8.2 Desktop Cursor-Reactive Experience

Desktop users should receive a richer interactive layer:

- Soft cursor glow in premium areas.
- Subtle tilt on selected cards.
- Controlled parallax on hero illustration layers.
- Reactive gradient lighting.
- Sidebar highlight movement.
- Hover depth on chart cards and action tiles.

Cursor effects must remain subtle and optimized. They must not be applied to every element.

## 8.3 Mobile Motion Experience

- Gentle floating illustration motion.
- Tap bounce feedback.
- Swipe actions for relevant list items.
- Bottom-sheet transitions.
- Smooth card stacking.
- Reduced particle density.

## 8.4 Motion Preference Controls

| Mode | Behavior |
|---|---|
| Full Motion | Default premium experience with parallax, glow, animated charts, and rich transitions |
| Balanced Motion | Keeps premium transitions while reducing background particles and strong parallax |
| Reduced Motion | Removes most non-essential animation |
| Motion Off | Uses only essential state transitions |

The website must respect the operating-system reduced-motion preference.

# 9. Information Architecture

## 9.1 Desktop Navigation

Left sidebar:

- Home
- Grocery Lists
- Expenses
- Reports
- Notifications
- Settings

Top header:

- Current month selector
- Global search
- Sync state
- Theme switch
- Profile menu

## 9.2 Mobile Navigation

Bottom navigation:

- Home
- Grocery
- Expenses
- Reports
- Settings

A prominent floating Add button opens the Quick Add menu.

# 10. Screen Inventory

The final website includes 22 user-facing views and supporting systems.

| Number | Screen or View |
|---|---|
| 1 | Animated Splash Screen |
| 2 | Welcome and Access Screen |
| 3 | Home Dashboard |
| 4 | Grocery Lists and Item Management |
| 5 | Expenses and Monthly Budget Tracker |
| 6 | Reports, Analytics, and Export Center |
| 7 | Settings, Profile, Sync, and Data Management |
| 8 | Email Login |
| 9 | Signup |
| 10 | Forgot Password |
| 11 | Guest-to-Cloud Merge Choice |
| 12 | Notifications Center |
| 13 | Receipt Upload and Preview |
| 14 | Export Configuration Modal |
| 15 | Export Progress and Success View |
| 16 | Offline Mode State |
| 17 | Empty-State System |
| 18 | Confirmation Modal System |
| 19 | Error and Recovery States |
| 20 | Skeleton Loading System |
| 21 | Global Search |
| 22 | Quick Add Command Modal |

# 11. Detailed Screen Requirements

## 11.1 Animated Splash Screen

### Purpose

Create a memorable app-like first impression while checking local data, login state, and connectivity.

### Required Elements

- Motion logo.
- Grocery basket plus khata checklist illustration.
- Product name.
- Tagline: Plan groceries. Track expenses. Save smarter.
- Soft loading indicator.
- Layered premium gradient background.
- Subtle floating grocery elements.

### Logic

- Detect authenticated user.
- Detect existing guest data.
- Detect offline state.
- Route authenticated users to dashboard.
- Route returning guest users to local dashboard.
- Route new users to welcome screen.
- Route offline returning users to local workspace.

## 11.2 Welcome and Access Screen

### Desktop Layout

- Left side: large animated branded illustration with cursor-reactive layers.
- Right side: access card.

### Mobile Layout

- Stacked layout.
- Illustration on top.
- Full-width actions below.

### Actions

- Continue as Guest.
- Continue with Google.
- Login with Email.
- Create Account.
- Forgot Password where relevant.

### Guest Explanation

The user must clearly understand that guest data stays in the current browser until cloud sync is enabled.

## 11.3 Authentication Views

### Email Login

- Email.
- Password.
- Show or hide password.
- Remember session.
- Forgot password.
- Validation.
- Inline error states.

### Signup

- Name.
- Email.
- Password.
- Confirm password.
- Terms acknowledgement.
- Validation.

### Forgot Password

- Email entry.
- Success state.
- Error state.
- Back to login.

### Guest-to-Cloud Merge Choice

After login from guest mode, show:

- Merge Guest Data.
- Use Cloud Data.
- Keep Local Data for Now.

The system must prevent accidental data loss.

## 11.4 Home Dashboard

### Header

- Greeting.
- Current month.
- Sync state.
- Guest or cloud mode indicator.
- Theme toggle.
- Profile menu.

### Summary Cards

- Monthly budget.
- Total spent.
- Remaining balance.
- Grocery spending.
- Pending grocery items.
- Pending bills.

### Quick Actions

- Add grocery item.
- Add expense.
- Create grocery list.
- Add monthly budget.
- Export report.
- View reports.

### Dashboard Content

- Animated budget progress.
- Category-wise spending chart.
- Monthly comparison chart.
- Grocery list preview.
- Recent expenses.
- Upcoming recurring bills.
- Rule-based smart insights.

## 11.5 Grocery Lists and Item Management

### Grocery List Types

- Monthly grocery list.
- Weekly list.
- Festival shopping list.
- Custom named list.

### List-Level Actions

- Create.
- Rename.
- Duplicate.
- Archive.
- Delete with confirmation.
- Copy previous list.
- Create from favorites.
- Export.
- Print.
- Share generated file.

### Item Fields

- Item name.
- Category.
- Quantity.
- Unit.
- Price per unit.
- Automatically calculated total.
- Purchased or pending status.
- Priority.
- Notes.
- Favorite toggle.

### Default Units

- Kilogram.
- Gram.
- Litre.
- Millilitre.
- Packet.
- Piece.
- Dozen.
- Bottle.
- Box.
- Custom unit.

### Item-Level Actions

- Add.
- Edit.
- Duplicate.
- Delete.
- Mark purchased.
- Mark pending.
- Quick quantity update.
- Reorder where appropriate.

### Smart Assistance

- Frequent items.
- Recent items.
- Favorite items.
- Duplicate warning.
- Category suggestion.
- Search.
- Filter.
- Sort.

### Summary Strip

- Total items.
- Purchased items.
- Pending items.
- Estimated total.
- Purchased amount.
- Remaining estimated amount.

## 11.6 Expenses and Monthly Budget Tracker

### Expense Fields

- Expense title.
- Amount.
- Category.
- Date.
- Payment method.
- Paid or unpaid state.
- Recurring toggle.
- Frequency when recurring.
- Notes.
- Optional receipt upload.
- Planned or unplanned label.

### Default Expense Categories

- Grocery.
- Rent.
- Electricity.
- Water.
- Gas.
- Internet.
- Mobile Recharge.
- Travel.
- Fuel.
- Shopping.
- Medical.
- Education.
- Entertainment.
- EMI.
- Subscription.
- Maintenance.
- Other.

### Payment Methods

- Cash.
- UPI.
- Debit card.
- Credit card.
- Bank transfer.
- Wallet.
- Custom payment method.

### Expense-Level Actions

- Add.
- Edit.
- Duplicate.
- Delete.
- Search.
- Filter.
- Sort.
- Date range filter.

### Smart Features

- Grocery-list purchase completion can create a grocery expense.
- Duplicate expense warning.
- Suggested category from title.
- Suggested recently used payment method.
- Highest-expense highlight.
- Offline save and later sync.

## 11.7 Monthly Budget Planner

- Set total monthly budget.
- Set category-wise budgets.
- Edit existing limits.
- Copy previous month.
- Display actual spending.
- Display remaining amount.
- Display budget percentage.
- Warn near category limit.
- Alert when overspent.
- Suggest future budget adjustments based on history.

## 11.8 Recurring Bills

### Fields

- Bill title.
- Amount.
- Category.
- Frequency.
- Due date.
- Reminder state.
- Paid or unpaid state.
- Active or inactive state.

### Actions

- Add recurring bill.
- Edit recurring bill.
- Mark paid.
- Mark unpaid.
- Mark skipped.
- Generate next cycle entry.
- Edit future entries.
- Delete with confirmation.

## 11.9 Reports, Analytics, and Export Center

### Report Filters

- Selected month.
- Custom date range.
- Comparison toggle.
- Category filter.
- Payment-method filter.
- Report type.
- Reset filters.

### Report Types

- Monthly expense summary.
- Grocery spending report.
- Category breakdown.
- Budget vs actual report.
- Monthly comparison.
- Bills and recurring-expense report.

### Charts

- Category donut chart.
- Budget-vs-actual bar chart.
- Monthly trend line chart.
- Category budget progress bars.

### Rule-Based Insights

Examples:

- Grocery expenses decreased compared with the previous month.
- Electricity spending crossed the planned category budget.
- Shopping is the highest variable-expense category.
- Three recurring bills remain unpaid.
- Savings improved compared with the previous month.

## 11.10 Settings, Profile, Sync, and Data Management

### Profile

- Name.
- Avatar or initials.
- Email.
- Guest mode state.
- Login action for guests.
- Logout.
- Delete account.

### Cloud Sync

- Sync state.
- Last successful sync.
- Online or offline indicator.
- Manual sync.
- Retry failed sync.
- Guest-data merge.
- Conflict resolution.
- Cloud backup state.

### Appearance

- Light theme.
- Dark theme.
- System theme.
- Accent style.
- Layout density.
- Card density.
- Chart animation toggle.

### Motion

- Full Motion.
- Balanced Motion.
- Reduced Motion.
- Motion Off.
- Cursor effects toggle.
- Parallax toggle.
- Floating background toggle.

### Regional Preferences

- Currency.
- Date format.
- First day of week.
- Monthly-cycle start date.
- Number formatting.

### Categories

- Add.
- Edit.
- Reorder.
- Archive.
- Restore.
- Delete with dependency warning.

### Payment Methods

- Add custom method.
- Edit.
- Reorder.
- Set default.
- Delete with dependency warning.

### Data Management

- Export full backup.
- Import backup.
- Preview import.
- Merge import.
- Replace existing data.
- Reset local data.
- Delete cloud data.
- Archive old lists.
- Clear cache.
- Remove old receipts.

## 11.11 Notifications Center

- Upcoming recurring bills.
- Unpaid bill alerts.
- Near-budget alerts.
- Overspending alerts.
- Sync errors.
- Export success.
- Backup reminders.
- Pending grocery reminders.
- Read or unread state.
- Mark all as read.
- Filter by type.
- Delete notification.

## 11.12 Receipt Upload and Preview

- Upload image from device.
- Desktop drag and drop.
- Preview.
- Zoom.
- Rotate.
- Replace.
- Remove.
- Download.
- Validate file size.
- Validate supported image type.
- Show upload progress.
- Retry failed upload.

## 11.13 Global Search

Search across:

- Grocery items.
- Grocery lists.
- Expenses.
- Categories.
- Bills.
- Reports.

Features:

- Recent searches.
- Suggestions.
- Quick filters.
- Highlighted results.
- Keyboard shortcut on desktop.

## 11.14 Quick Add Command Modal

Actions:

- Add grocery item.
- Add expense.
- Create grocery list.
- Add recurring bill.
- Set budget.
- Export report.

Desktop presentation: compact command-style modal.

Mobile presentation: animated bottom sheet.

# 12. Export Requirements

## 12.1 Grocery PDF Export - Strict Standard

Every grocery PDF must be colorful, graphical, category-wise grouped, compact, and visually premium.

### Required Characteristics

- Grocery Khata logo and branding.
- Selected grocery list title.
- Selected month or date.
- Generated date.
- Item count.
- Purchased count.
- Pending count.
- Estimated total.
- Purchased total.
- Remaining estimated total.
- Category-wise grouped sections.
- Premium category headers.
- Category icons where practical.
- Color-coded category bands.
- Checkbox-style purchased state.
- Item name.
- Quantity.
- Unit.
- Price information when selected.
- Notes only where present and enabled.
- Category subtotal.
- Final grand-total panel.
- Footer with page number.
- Automatic multi-page support.
- Clean page breaks.
- Minimal unused whitespace.
- A4 print optimization.

### Required Visual Feel

- Warm ivory background.
- Deep emerald title area.
- Botanical green highlights.
- Sophisticated category colors.
- Muted gold accents.
- Strong readable typography.
- Compact rows.
- Graphical but practical layout.

### Grocery PDF Export Options

- Purchased items only.
- Pending items only.
- Complete list.
- Include prices.
- Include notes.
- Include category totals.
- Include branding.
- Print.
- Download.
- Share on supported devices.

## 12.2 Monthly Expense PDF Export

Required sections:

- Branded header.
- Selected month or custom range.
- Total budget.
- Total spent.
- Remaining balance.
- Savings percentage.
- Fixed expenses.
- Variable expenses.
- Grocery spending.
- Unpaid bills.
- Category-wise visual summary.
- Compact charts.
- Budget-vs-actual bars.
- Recurring-bill summary.
- Expense table.
- Overspending highlights.
- Rule-based insights.
- Footer and page number.

## 12.3 PDF Quality Acceptance Criteria

- No plain unstyled tables.
- No black-and-white-only report unless explicitly chosen for printing.
- No oversized blank spaces.
- No clipped content.
- No overlapping content.
- No broken glyphs.
- No unreadable tiny text.
- Correct totals.
- Correct category grouping.
- Correct page breaks.

## 12.4 Excel Export Requirements

### Grocery Workbook Sheets

- List Summary.
- All Items.
- Purchased Items.
- Pending Items.
- Category Totals.

### Expense Workbook Sheets

- Summary.
- All Expenses.
- Category Breakdown.
- Recurring Bills.
- Budget vs Actual.
- Payment Methods.

### Excel Quality Requirements

- Styled headers.
- Frozen header rows where useful.
- Auto-sized columns.
- Currency formatting.
- Date formatting.
- Category grouping.
- Totals.
- Clean workbook names.
- Meaningful sheet names.
- No raw internal IDs unless required for backup.

# 13. Data Model Blueprint

## 13.1 User Profile

Required fields:

- User identifier.
- Name.
- Email.
- Avatar URL.
- Currency.
- Language.
- Theme.
- Motion preference.
- Monthly cycle start.
- Created timestamp.
- Updated timestamp.
- Last sync timestamp.

## 13.2 Grocery List

Required fields:

- List identifier.
- User identifier where applicable.
- Title.
- List type.
- Month key.
- Archived state.
- Created timestamp.
- Updated timestamp.

## 13.3 Grocery Item

Required fields:

- Item identifier.
- List identifier.
- Item name.
- Category identifier.
- Quantity.
- Unit.
- Price per unit.
- Total amount.
- Purchased state.
- Priority.
- Notes.
- Favorite state.
- Created timestamp.
- Updated timestamp.

## 13.4 Expense

Required fields:

- Expense identifier.
- User identifier where applicable.
- Title.
- Amount.
- Category identifier.
- Payment-method identifier.
- Date.
- Paid state.
- Recurring state.
- Recurring rule.
- Receipt reference.
- Notes.
- Source.
- Planned or unplanned state.
- Created timestamp.
- Updated timestamp.

## 13.5 Monthly Budget

Required fields:

- Month key.
- Total budget.
- Category budgets.
- Created timestamp.
- Updated timestamp.

## 13.6 Recurring Bill

Required fields:

- Bill identifier.
- Title.
- Amount.
- Category identifier.
- Frequency.
- Due day.
- Reminder state.
- Active state.
- Last generated timestamp.
- Created timestamp.
- Updated timestamp.

## 13.7 Category

Required fields:

- Category identifier.
- Category type.
- Name.
- Icon.
- Archived state.
- Display order.

## 13.8 Payment Method

Required fields:

- Payment-method identifier.
- Name.
- Icon.
- Default state.
- Display order.

## 13.9 Notification

Required fields:

- Notification identifier.
- Type.
- Title.
- Message.
- Read state.
- Created timestamp.

# 14. Firebase Architecture

## 14.1 Firebase Services

| Firebase Service | Purpose |
|---|---|
| Firebase Authentication | Email-password login, Google login, password reset |
| Cloud Firestore | Synced grocery, expense, budget, bill, category, payment, and notification records |
| Cloud Storage | Optional receipt-image uploads |
| Firestore Security Rules | User-scoped read and write authorization plus validation |
| Storage Security Rules | User-scoped receipt-file access |

## 14.2 Firestore Collection Structure

Use a user-scoped document hierarchy:

- User profile document.
- Grocery-list subcollection.
- Grocery-item subcollection inside each list.
- Expense subcollection.
- Budget subcollection.
- Recurring-bill subcollection.
- Category subcollection.
- Payment-method subcollection.
- Notification subcollection.

## 14.3 Storage Structure

Receipt images must use a user-scoped structure organized by user and expense.

## 14.4 Authentication Requirements

- Enable email-password sign-in.
- Enable Google sign-in.
- Support password reset.
- Preserve signed-in state.
- Handle login failure clearly.
- Add the final GitHub Pages production domain to Firebase Authentication authorized domains where required.
- Add any future custom production domain to authorized domains.

## 14.5 Security Requirements

- A signed-in user must only access their own cloud data.
- Guest data must stay local until the user chooses to sync.
- Receipt access must remain user-scoped.
- Security rules must validate required fields and ownership.
- Rules must be tested before release.
- Never rely only on obscuring Firebase web configuration.
- Never commit service-account private keys, admin credentials, or secret server keys to GitHub.

# 15. Local-First and Offline Strategy

## 15.1 Guest Mode

Guest mode must work without login.

Guest data includes:

- Grocery lists.
- Grocery items.
- Expenses.
- Budgets.
- Categories.
- Payment methods.
- Settings.
- Pending sync state where relevant.

Use an IndexedDB-backed local repository rather than relying only on a small local-storage object.

## 15.2 Logged-In Mode

Logged-in users should receive:

- Local cached data.
- Cloud synchronization.
- Visible sync state.
- Safe queued updates while offline.
- Retry flow when sync fails.

## 15.3 Conflict Handling

Every important record must contain timestamps and mutation metadata.

Conflict strategy:

- Preserve new local records.
- Preserve new cloud records.
- Prefer the newer version when safe.
- Show a review dialog for destructive or ambiguous conflicts.
- Never silently delete local data during guest-to-cloud migration.

## 15.4 Sync States

- Synced.
- Syncing.
- Offline - changes saved locally.
- Sync failed - retry available.

# 16. GitHub Pages Hosting Requirements

## 16.1 Hosting Decision

The production website must be deployed to GitHub Pages from the GitHub repository using GitHub Actions.

## 16.2 Static Hosting Compatibility

The website must remain compatible with static hosting:

- No server-rendering requirement.
- No custom backend server requirement.
- Firebase client SDK handles cloud services.
- All client-side assets must build into a static production output folder.

## 16.3 Repository-Path Compatibility

GitHub Pages project sites commonly use a repository subpath. The Vite production configuration must account for the repository base path when the site is published under a project URL rather than an account-root URL.

## 16.4 Routing Compatibility

Because GitHub Pages is static hosting, client-side navigation must avoid refresh-related route failures. Use a routing strategy that is safe for GitHub Pages, such as hash-based routing, unless a carefully tested fallback strategy is added.

## 16.5 Deployment Workflow

The GitHub Actions deployment process must:

- Run on the intended branch.
- Install dependencies.
- Run quality checks.
- Build the production site.
- Upload the production artifact.
- Deploy to GitHub Pages.
- Fail clearly if the build fails.

## 16.6 GitHub Repository Rules

The repository must include:

- Clear project README.
- Setup instructions.
- Local development instructions.
- Firebase setup instructions.
- Deployment instructions.
- Environment-file example without private secrets.
- Git ignore rules.
- License decision.
- Issue-free production build.

The repository must not include:

- Service-account private keys.
- Admin SDK private credentials.
- Personal exported grocery data.
- Real receipt images.
- Sensitive backup files.
- Local environment files containing sensitive values.

# 17. Visual Studio Code Development Requirements

## 17.1 Development Environment

The website will be developed in Visual Studio Code. The project must be organized so that a developer or coding assistant can work module-by-module without confusion.

## 17.2 Required Project Discipline

- Use a clean, scalable folder structure.
- Separate visual components, screens, data services, local storage, cloud sync, export logic, validation, and utilities.
- Use reusable components.
- Use consistent naming.
- Keep design tokens centralized.
- Keep motion settings centralized.
- Keep Firebase initialization isolated.
- Keep export templates isolated.
- Keep business calculations testable.
- Keep guest and cloud repositories abstracted behind clear interfaces.

## 17.3 Development Workflow

The coding process must follow this order:

1. Project setup and quality tooling.
2. Design tokens and responsive shell.
3. Motion foundation.
4. Splash and access flow.
5. Guest repository.
6. Firebase authentication.
7. Firestore repository and sync.
8. Dashboard.
9. Grocery module.
10. Expense module.
11. Budget and recurring bills.
12. Reports and charts.
13. PDF and Excel exports.
14. Settings and backup.
15. Notifications and global search.
16. GitHub Pages deployment workflow.
17. Security-rule testing.
18. Cross-device QA.
19. Production build audit.

# 18. Non-Functional Requirements

## 18.1 Performance

- Premium UI must remain smooth on typical phones and desktops.
- Prioritize efficient transform and opacity motion.
- Limit expensive pointer-reactive effects to selected premium areas.
- Lazy-load heavy screens and export logic where practical.
- Avoid loading all receipts at once.
- Keep chart rendering efficient.
- Use skeleton states for perceived performance.

## 18.2 Accessibility

- Respect reduced-motion preferences.
- Maintain readable contrast.
- Use keyboard navigation on desktop.
- Provide visible focus states.
- Provide accessible labels for form controls.
- Do not rely on color alone for status.
- Use clear validation messages.
- Ensure comfortable touch targets.

## 18.3 Reliability

- Prevent silent data loss.
- Validate all forms.
- Handle offline actions.
- Retry failed sync and receipt upload.
- Confirm destructive actions.
- Warn about unsaved changes.
- Recover gracefully from export failure.

## 18.4 Security

- Use Firebase Authentication.
- Enforce Firestore and Storage Security Rules.
- Validate imports.
- Validate receipt type and size.
- Re-authenticate before destructive cloud deletion where necessary.
- Never commit private service credentials.

## 18.5 Browser Support

The production website must be tested on modern desktop and mobile browsers, with priority on current Chromium-based browsers and mobile Chrome. Core flows must remain usable on common modern browsers.

# 19. Loading, Empty, Error, and Recovery States

Every important module must include:

| State | Required Behavior |
|---|---|
| Loading | Skeleton cards, shimmer rows, or lightweight branded loading states |
| Empty | Helpful illustration, clear explanation, and primary action |
| Error | Clear message, retry action, safe fallback |
| Offline | Continue locally and show pending sync state |
| Syncing | Visible cloud-sync status |
| Uploading | Receipt-upload progress and retry |
| Exporting | Step-based export progress |
| Destructive Action | Consequence-focused confirmation dialog |
| Duplicate Entry | Warning with continue, edit, or cancel choice |
| Unsaved Changes | Leave-page warning |

# 20. Analytics and Calculation Requirements

## 20.1 Required Calculations

- Item total equals quantity multiplied by price per unit.
- Grocery-list total equals sum of included item totals.
- Purchased amount equals sum of purchased item totals.
- Pending amount equals sum of pending item totals.
- Monthly total expense equals sum of expenses within the selected month.
- Remaining budget equals monthly budget minus total expense.
- Category remaining amount equals category budget minus category spending.
- Savings percentage must use a clearly defined formula and handle zero-budget cases safely.
- Month-over-month comparison must handle missing prior-month data gracefully.

## 20.2 Validation

- Amounts cannot be negative.
- Required names cannot be blank.
- Dates must be valid.
- Quantity must be valid.
- Category must exist.
- Payment method must exist.
- Receipt file must satisfy type and size limits.
- Imported backup must match the expected schema.

# 21. Testing and QA Checklist

## 21.1 Functional QA

- Guest entry creation.
- Guest reload persistence.
- Login.
- Signup.
- Google sign-in.
- Password reset.
- Guest-to-cloud merge.
- Cloud sync.
- Offline entry creation.
- Reconnection sync.
- Grocery list creation.
- Grocery item calculations.
- Expense calculations.
- Budget warnings.
- Recurring bills.
- Receipt upload.
- Receipt preview.
- Reports.
- PDF export.
- Excel export.
- Print.
- Import backup.
- Export backup.
- Reset actions.
- Delete-account flow.

## 21.2 Visual QA

- Light theme.
- Dark theme.
- Premium typography.
- Premium palette consistency.
- Desktop cursor motion.
- Mobile touch feedback.
- Full Motion.
- Balanced Motion.
- Reduced Motion.
- Motion Off.
- Responsive cards.
- Charts.
- Empty states.
- Skeleton loaders.
- Modals.
- Drawers.
- Bottom sheets.

## 21.3 Export QA

- Grocery PDF category grouping.
- Grocery PDF colors.
- Grocery PDF compact spacing.
- Grocery PDF page breaks.
- Grocery PDF totals.
- Grocery PDF fonts.
- Expense PDF charts.
- Expense PDF totals.
- Excel sheet names.
- Excel headers.
- Excel totals.
- Excel formatting.
- Print readability.

## 21.4 GitHub Pages QA

- Clean production build.
- Correct base path.
- Working asset paths.
- Working refresh-safe routing strategy.
- Working GitHub Actions workflow.
- Successful Pages deployment.
- Working Firebase authentication on deployed domain.
- Working Firestore access on deployed domain.
- Working receipt upload on deployed domain.
- No private credentials in repository history.

# 22. Release Acceptance Standard

The website is ready for release only when:

- Every approved screen exists.
- Every approved action works.
- No button is a placeholder.
- No screen is unused.
- No incomplete logic remains.
- No visible console errors remain in normal use.
- No broken navigation remains.
- No data-loss scenario remains unhandled.
- Guest mode works.
- Cloud mode works.
- Offline mode works.
- Exports look premium.
- Mobile and desktop layouts feel polished.
- GitHub Pages deployment succeeds from the repository workflow.
- Firebase Security Rules are validated and tested.
- Final production build has been audited.

# 23. Development Modules

| Module | Scope |
|---|---|
| 1 | VS Code project setup, TypeScript, Vite, quality tooling, Git setup |
| 2 | Premium design tokens, typography, palette, responsive shell, motion foundation |
| 3 | Splash, welcome, guest mode, login, signup, password reset |
| 4 | IndexedDB-backed local repository and offline handling |
| 5 | Firebase initialization, authentication, Firestore, Storage, and secure sync |
| 6 | Dashboard, cards, charts, insights, quick actions |
| 7 | Grocery lists, items, categories, favorites, suggestions |
| 8 | Expense tracker, payment methods, receipts, recurring bills |
| 9 | Monthly budgets, alerts, calculations |
| 10 | Reports, analytics, PDF exports, Excel exports, print support |
| 11 | Settings, theme, motion, categories, backup, import, cleanup |
| 12 | Notifications, search, modals, empty states, error recovery |
| 13 | GitHub Actions deployment to GitHub Pages |
| 14 | Security rules, testing, performance optimization, production audit |

# 24. AI Coding Assistant Master Directive

Use the following directive whenever a coding assistant is asked to implement Grocery Khata in Visual Studio Code:

> Build the Grocery Khata website exactly according to the approved PRD. Use React, TypeScript, and Vite. The project must run locally in Visual Studio Code and deploy to GitHub Pages through GitHub Actions. Use Firebase Authentication, Cloud Firestore, and Cloud Storage for optional cloud sync and receipt uploads while preserving complete guest-mode local functionality with an IndexedDB-backed repository. Use a static-hosting-safe routing approach and correctly support the GitHub Pages repository base path. Do not remove approved features. Do not create placeholder screens, dummy buttons, incomplete actions, or half-working logic. Implement every required loading, empty, offline, retry, validation, sync, export, and error state. Preserve the approved premium design direction: rare modern typography, curated costly color combinations, glass depth, rich responsive layouts, meaningful cursor-reactive motion, mobile touch feedback, rich dark mode, and accessibility-friendly reduced-motion support. Grocery PDF exports must always be colorful, graphical, compact, category-wise grouped, professionally styled, and optimized for minimal unused space. Expense PDFs must include premium visual summaries and compact charts. Excel exports must contain styled, organized sheets. Before release, audit the complete codebase, Firebase rules, local storage, authentication, routing, GitHub Pages deployment, build output, responsiveness, browser behavior, calculations, PDF exports, Excel exports, performance, and security. Fix all errors and warnings that affect quality. Never commit service-account keys, admin credentials, receipt files, real backups, or sensitive user data to GitHub.

# 25. Future Upgrades

Potential later upgrades:

- AI receipt OCR.
- Voice grocery entry.
- Barcode scanning.
- Grocery price history.
- Household sharing.
- Multi-user family accounts.
- Smart recurring-expense detection.
- Scheduled external reminders.
- WhatsApp sharing enhancements.
- Progressive Web App installation refinements.
- Native mobile application wrapper.
- Automated monthly report delivery.

# 26. Reference Notes for Implementation

The implementation plan aligns with the following official documentation:

1. GitHub Docs: Using custom workflows with GitHub Pages - https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
2. Vite Docs: Deploying a Static Site - https://vite.dev/guide/static-deploy
3. Firebase Docs: Get Started with Firebase Authentication on Websites - https://firebase.google.com/docs/auth/web/start
4. Firebase Docs: Authenticate Using Google with JavaScript - https://firebase.google.com/docs/auth/web/google-signin
5. Firebase Docs: Access Data Offline with Cloud Firestore - https://firebase.google.com/docs/firestore/manage-data/enable-offline
6. Firebase Docs: Get Started with Cloud Firestore Security Rules - https://firebase.google.com/docs/firestore/security/get-started
7. Firebase Docs: Test Cloud Firestore Security Rules - https://firebase.google.com/docs/firestore/security/test-rules-emulator
8. Firebase Docs: Upload Files with Cloud Storage on Web - https://firebase.google.com/docs/storage/web/upload-files
9. Firebase Docs: Learn About Using and Managing API Keys for Firebase - https://firebase.google.com/docs/projects/api-keys
10. GitHub Docs: Configuring a Custom Domain for GitHub Pages - https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site

# 27. Final Approval Record

This PRD reflects the approved Grocery Khata blueprint and the strict final requirements:

- Development in Visual Studio Code.
- Hosting on GitHub Pages from GitHub.
- Firebase-powered optional cloud sync.
- Guest mode and offline support.
- Premium, rare, modern, costly visual feel.
- Rich live-motion UI.
- High-quality category-wise colorful graphical grocery PDF exports.
- Premium expense PDF exports and styled Excel exports.
- No generic UI, incomplete flows, dummy actions, or unsafe repository practices.
