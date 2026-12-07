# FinMate

A personal finance management web application built with HTML, CSS and vanilla JavaScript.

## Current version: Phase 2 transaction management

- Responsive application shell and navigation
- Dark and light themes with persistent preference
- LocalStorage data layer with schema versioning
- Initial transaction, budget and recurring-rule data collections
- INR formatting to two decimal places and integer-paise money representation
- Add, edit and delete income and expense transactions
- Transaction categories, payment modes, provider/account labels and optional cashback
- Search and filters for type, category, payment mode, provider and date range
- Recent five transactions displayed on the dashboard

## Run locally

Because this project uses browser storage, run it through a local development server.

### Option 1: VS Code

1. Open the `FinMate` folder in VS Code.
2. Install the Live Server extension if it is not already installed.
3. Right-click `index.html`.
4. Select **Open with Live Server**.

### Option 2: Python

From the project folder, run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Data storage

Application data is stored in browser LocalStorage under:

`finmate_data`

The initial schema includes:

- `settings`
- `transactions`
- `budgets`
- `recurringRules`

Money values are represented as integer paise to avoid common floating-point rounding errors.

## Current status

Phase 2 transaction management is implemented. Dashboard totals and the recent-five list now use saved transaction data. Charts, budget management, recurring transaction processing, and exports are planned for subsequent phases.

## Privacy note

LocalStorage is browser-specific and is not encrypted. Do not treat this starter version as a secure vault for sensitive financial credentials. Backups and restore functionality are planned.

---

Built with precision.

**FinMate | Personal Finance Management**
