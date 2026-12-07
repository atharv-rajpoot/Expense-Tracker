# FinMate

![FinMate Banner](assets/finmate-logo.png)

![Platform](https://img.shields.io/badge/Platform-Web%20Application-blue)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Charts-Chart.js-FF6384?logo=chartdotjs&logoColor=white)
![Storage](https://img.shields.io/badge/Storage-LocalStorage-green)
![Currency](https://img.shields.io/badge/Currency-INR-138808)
![License](https://img.shields.io/badge/License-MIT-lightgrey)

**FinMate** is a personal finance tracking web application designed to make managing income, expenses, and spending patterns simpler and more organized.

It provides a clean dashboard, transaction management, spending insights, and recurring transaction scheduling, all within a browser-based workspace.

---

## Overview

FinMate aims to provide a simple and accessible way to understand personal finances without requiring account registration or connecting a bank account.

The application stores financial records locally in the user's browser using LocalStorage.

## Features

### 1. Dashboard
- Overview of total income and expenses.
- Remaining balance calculation.
- Cashback tracking.
- Daily average spending.
- Top spending category.
- Expense breakdown using a doughnut chart.
- Recent transaction overview.

### 2. Transaction Management
- Add income and expense records.
- Edit and delete transactions.
- Categorize financial activity.
- Record payment modes and providers.
- Track cashback and its credit status.
- Search and filter transaction records.

### 3. Spending History
- Monthly expense tracking.
- Year-wise spending overview.
- Highest and lowest spending months.
- Monthly category breakdown.
- Visual spending trends.

### 4. Recurring Transactions
- Create recurring income and expense schedules.
- Daily, weekly, monthly, and yearly frequencies.
- Pause and resume schedules.
- Edit and delete recurring schedules.
- Automatically generate due transactions when the application opens.
- Prevent duplicate generation.
- Process missed occurrences.

### 5. Theme Customization
- Dark theme.
- Light theme.
- Animated sliding theme switch.
- Theme preference saved locally.

## Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Application logic |
| Chart.js | Financial data visualization |
| LocalStorage | Local data persistence |

## Project Structure

```text
FinMate/
│
├── assets/
│   ├── finmate-logo.png
│   └── finmate-icon.png
│
├── css/
│   ├── style.css
│   └── responsive.css
│
├── js/
│   ├── storage.js
│   ├── utils.js
│   ├── transactions.js
│   ├── history.js
│   ├── recurring.js
│   └── app.js
│
├── index.html
└── README.md
```

## Getting Started

### Prerequisites

- A modern web browser.
- Visual Studio Code (recommended).
- Live Server extension for VS Code (recommended).

### Installation

1. Clone the repository:

```bash
git clone https://github.com/YOUR-USERNAME/FinMate.git
```

2. Open the project folder:

```bash
cd FinMate
```

3. Open the folder in Visual Studio Code.

4. Install the Live Server extension if you do not already have it.

5. Right-click `index.html` and select **Open with Live Server**.

6. FinMate will open in your browser.

## Data Storage and Privacy

FinMate uses browser LocalStorage to store financial records and application preferences.

- No account registration is required.
- No bank account connection is required.
- Financial records remain in the browser's local storage.
- Data is not automatically synchronized between devices or browsers.
- Clearing browser storage may permanently remove saved records.

**Important:** LocalStorage is not encrypted financial storage. Avoid using FinMate as the sole record of important financial information.

## Financial Calculation

FinMate uses integer paise internally to maintain monetary precision.

- Income is calculated from recorded income transactions.
- Expenses are calculated from recorded expense transactions.
- Credited cashback contributes to the remaining balance.
- Investments are treated as financial outflows.
- Pending cashback is not included in the balance.

## Current Limitations

- No cloud synchronization.
- No user authentication.
- No direct bank integration.
- No automatic bank transaction detection.
- Recurring transactions are generated when the application is opened, not while it is closed.
- Data is browser-specific.

## Future Improvements

Potential improvements include:

- Data export and import.
- More detailed financial analytics.
- Improved transaction reporting.
- Additional customization options.
- Enhanced data backup capabilities.

## Contributing

This is a personal development project. Suggestions, bug reports, and improvement ideas are welcome.

## License

This project is licensed under the MIT License.

---
**Created by Atharv Rajpoot**

[![GitHub](https://img.shields.io/badge/GitHub-atharv--rajpoot-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/atharv-rajpoot)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/atharv-rajpoot/)

![Built with Curiosity](https://img.shields.io/badge/Built%20with-Curiosity%20%E2%9A%A1-orange?style=for-the-badge)

*Learning, experimenting, and building one project at a time.*



<p align="center">
  **FinMate**
  <br>
  Personal finance, made clearer.
  <br><br>
  Built with curiosity, consistency, and a little bit of code.
</p>
