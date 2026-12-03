# FinSim — Financial Simulation Lab

**Understand money. Simulate decisions. Plan your financial future.**

FinSim is a browser-based financial planning and simulation environment designed to help users explore personal finance, budgeting, investments, loans, savings, retirement planning, and financial decision-making.

It combines interactive financial calculators, scenario simulations, portfolio analysis, and educational tools in one unified workspace.

---

## Overview

FinSim makes complex financial concepts easier to understand through interactive simulations and practical financial planning tools.

Users can create budgets, track transactions, estimate loan payments, explore compound interest, simulate investment portfolios, and evaluate different financial scenarios.

The application follows a local-first architecture, allowing users to manage their financial data and run simulations directly in their browser without requiring external APIs or cloud infrastructure.

## Features

The following describes the intended feature set. Update this list to reflect the features implemented in your current version.

### 1. Financial Dashboard
- Overview of financial activity.
- Income and expense summaries.
- Budget status.
- Savings progress.
- Net worth overview.
- Financial goal summaries.
- Interactive financial charts.

### 2. Budget Manager
- Create monthly and custom budgets.
- Organize expenses into categories.
- Set category spending limits.
- Track actual versus planned spending.
- Monitor remaining budgets.
- Review spending trends.

### 3. Transaction Manager
- Record income and expenses.
- Categorize transactions.
- Search and filter transaction history.
- Edit and delete records.
- View transaction summaries.
- Import and export supported data formats.

### 4. Net Worth Tracker
- Record assets and liabilities.
- Calculate total net worth.
- Track financial changes over time.
- Visualize asset distribution.
- Compare historical snapshots.

### 5. Compound Interest Calculator
- Calculate compound growth.
- Configure principal amounts.
- Adjust interest rates.
- Select investment durations.
- Explore compounding frequencies.
- Visualize growth over time.

### 6. Investment Simulator
- Create hypothetical investment scenarios.
- Configure initial and recurring contributions.
- Explore different return assumptions.
- Compare investment strategies.
- Visualize projected portfolio growth.

### 7. Portfolio Simulator
- Create virtual portfolios.
- Add asset categories.
- Configure allocation percentages.
- Simulate portfolio performance.
- Analyze diversification.
- Compare alternative allocations.

### 8. Monte Carlo Simulation Lab
- Run probabilistic financial simulations.
- Generate multiple possible outcome paths.
- Explore return variability.
- Analyze outcome distributions.
- Compare best-case, median, and worst-case scenarios.
- Configure simulation assumptions and iteration counts.

### 9. Loan and EMI Calculator
- Calculate monthly loan payments.
- Configure principal and interest rates.
- Adjust loan tenure.
- Generate repayment schedules.
- Analyze interest and principal components.
- Compare loan scenarios.

### 10. Debt Management
- Record outstanding debts.
- Track repayment progress.
- Explore debt repayment strategies.
- Compare snowball and avalanche methods.
- Estimate payoff timelines.
- Visualize remaining balances.

### 11. Retirement Planner
- Configure retirement age.
- Estimate future financial requirements.
- Explore savings contributions.
- Adjust inflation assumptions.
- Simulate retirement scenarios.
- Analyze projected retirement funds.

### 12. Savings Goals
- Create savings targets.
- Configure target amounts and deadlines.
- Track contribution progress.
- Estimate time to reach goals.
- Compare savings scenarios.

### 13. Financial Scenario Builder
- Create hypothetical financial situations.
- Change income and expense assumptions.
- Compare alternative decisions.
- Explore long-term financial outcomes.
- Save and revisit scenarios.

### 14. Inflation and Purchasing Power
- Explore the impact of inflation.
- Compare present and future purchasing power.
- Adjust inflation assumptions.
- Visualize long-term changes in money value.

### 15. Financial Analytics
- Income and expense trends.
- Budget performance.
- Savings rate analysis.
- Portfolio allocation charts.
- Debt reduction progress.
- Financial goal tracking.
- Historical financial summaries.

### 16. Reports and Export
- Generate financial summaries.
- Review simulation results.
- Export supported reports.
- Preserve saved scenarios.
- Manage local financial records.

### 17. Financial Learning Lab
- Interactive financial concepts.
- Compound interest demonstrations.
- Investment risk education.
- Budgeting exercises.
- Loan and debt examples.
- Guided financial simulations.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type-safe development |
| Vite | Development and build tooling |
| Tailwind CSS / CSS | Styling and responsive layouts |
| Zustand | State management |
| IndexedDB | Local data persistence |
| Web Workers | Background simulations |
| SVG / Canvas | Financial charts and visualizations |
| Vitest | Testing |

Adjust this table to match the actual dependencies used in your repository.

## Design System

FinSim uses a modern lavender-and-white financial dashboard design.

- Soft lavender backgrounds
- White workspace surfaces
- Violet primary accents
- Subtle pink highlights
- Clean financial dashboards
- Readable charts and tables
- Consistent cards and panels
- Responsive layouts

The interface aims to make financial information understandable without overwhelming users.

## Project Architecture

Suggested project structure:

```text
finsim/
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── modules/
│   │   ├── dashboard/
│   │   ├── budget/
│   │   ├── transactions/
│   │   ├── net-worth/
│   │   ├── compound-interest/
│   │   ├── investments/
│   │   ├── portfolio/
│   │   ├── monte-carlo/
│   │   ├── loans/
│   │   ├── debt-management/
│   │   ├── retirement/
│   │   ├── savings-goals/
│   │   ├── scenarios/
│   │   ├── inflation/
│   │   ├── analytics/
│   │   ├── reports/
│   │   └── learning/
│   ├── engine/
│   │   ├── calculations/
│   │   ├── compound-interest/
│   │   ├── portfolio/
│   │   ├── monte-carlo/
│   │   ├── loans/
│   │   ├── retirement/
│   │   └── scenarios/
│   ├── store/
│   ├── hooks/
│   ├── workers/
│   ├── utils/
│   ├── types/
│   └── styles/
├── tests/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

This is a suggested architecture. Adapt it to the actual repository structure.

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git

### Installation

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
```

Navigate into the project directory:

```bash
cd finsim
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Production Build

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Type Checking and Testing

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Run tests:

```bash
npx vitest run
```

These commands assume the corresponding dependencies and scripts are configured.

## Local-First Architecture

FinSim is designed to run its core financial calculations and simulations locally.

- No API keys required.
- No mandatory cloud backend.
- No remote financial data service required.
- Local financial data persistence through IndexedDB.
- Browser-based financial calculations.
- Web Workers for computationally intensive simulations.
- User-controlled financial records.

## Financial Calculation Principles

Financial calculations should prioritize accuracy, transparency, and reproducibility.

Key principles include:

- Use decimal-safe arithmetic for monetary values.
- Apply explicit rounding rules.
- Validate financial inputs and assumptions.
- Clearly distinguish nominal and inflation-adjusted values.
- Make compounding frequencies explicit.
- Use reproducible random seeds for Monte Carlo simulations where supported.
- Display simulation assumptions alongside results.
- Avoid presenting hypothetical projections as guaranteed outcomes.

## Financial Disclaimer

FinSim is an educational financial simulation and planning tool.

- It does not provide personalized financial, investment, tax, or legal advice.
- Investment projections are hypothetical and do not guarantee future returns.
- Simulated market outcomes are not predictions of actual market performance.
- Users should independently verify important financial decisions with qualified professionals.
- Financial data entered into the application is managed according to the application's local storage and export implementation.

## Roadmap

Potential development milestones:

- [x] Complete financial dashboard
- [x] Expand budget management
- [x] Implement transaction tracking
- [x] Build net worth tracker
- [x] Complete compound interest calculator
- [x] Expand investment simulator
- [x] Implement portfolio simulator
- [x] Build Monte Carlo simulation engine
- [x] Complete loan and EMI calculator
- [x] Expand debt management tools
- [x] Implement retirement planning
- [x] Add savings goal tracking
- [x] Build financial scenario comparison
- [x] Expand inflation analysis
- [x] Improve financial reports and exports
- [x] Expand automated test coverage

Update this checklist as features are completed.

## Testing Strategy

Testing should cover:

- Financial calculation accuracy.
- Compound interest formulas.
- EMI and loan amortization.
- Budget calculations.
- Net worth calculations.
- Portfolio allocation.
- Monte Carlo reproducibility.
- Retirement projections.
- Inflation adjustments.
- Monetary rounding and precision.
- Input validation.
- IndexedDB persistence.
- Data import and export.
- Component behavior.
- Type safety.
- Production builds.

## Contributing

Contributions, bug reports, feature suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run relevant tests and checks.
5. Submit a pull request with a clear description.

## License

Add a `LICENSE` file to specify the terms under which the project can be used and distributed. Choose a license, such as MIT, only if it matches your intentions.

---

**FinSim — Simulate possibilities. Understand your finances. Make informed decisions.**
