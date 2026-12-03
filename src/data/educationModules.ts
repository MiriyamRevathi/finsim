export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EducationModule {
  id: string;
  title: string;
  topic: string;
  readingMinutes: number;
  summary: string;
  keyFormula: string;
  concepts: string[];
  workedExample: {
    scenario: string;
    steps: string[];
    result: string;
  };
  practicalChallenge: {
    prompt: string;
    targetWorkspace: string;
    hint: string;
  };
  quiz: QuizQuestion[];
}

export const EDUCATION_MODULES: EducationModule[] = [
  {
    id: 'budgeting',
    title: 'Cash Flow & Budgeting Architecture',
    topic: 'Budgeting',
    readingMinutes: 5,
    summary: 'How zero-based and percentage-based budgets convert raw income into deliberate savings capacity.',
    keyFormula: 'Savings Rate = (Net Income − Total Expenses) / Net Income',
    concepts: [
      'Fixed obligations (housing, insurance, debt minimums) create your baseline burn rate; discretionary outlays determine flexibility.',
      'Tracking budget utilization against spending thresholds catches drift early before a full quarter passes.',
      'A high savings rate compounds twice: it lowers the lifestyle expense you must fund later while increasing investable capital today.',
    ],
    workedExample: {
      scenario: 'Net monthly income is $6,000, fixed costs are $2,700, variable spending is $1,500.',
      steps: [
        'Total expenses = $2,700 + $1,500 = $4,200',
        'Monthly savings = $6,000 − $4,200 = $1,800',
        'Savings rate = $1,800 / $6,000 = 30.0%',
      ],
      result: '$1,800/month saved (30.0% savings rate)',
    },
    practicalChallenge: {
      prompt: 'Open the Budget Manager and adjust Discretionary categories to reach at least a 35% planned savings rate.',
      targetWorkspace: 'budgets',
      hint: 'Compare Planned Savings against Planned Income at the top of the Budget Manager.',
    },
    quiz: [
      {
        id: 'b_q1',
        question: 'If net monthly income is $5,000 and total expenses are $3,750, what is the savings rate?',
        options: ['20%', '25%', '33%', '75%'],
        correctIndex: 1,
        explanation: '($5,000 − $3,750) / $5,000 = $1,250 / $5,000 = 25%.',
      },
      {
        id: 'b_q2',
        question: 'Why does reducing permanent monthly expenses accelerate financial independence faster than an identical pay raise alone?',
        options: [
          'Expenses are never affected by inflation',
          'Lower expenses both increase monthly savings AND reduce the future corpus needed to sustain living costs',
          'Budgets eliminate investment volatility',
          'Fixed costs always have zero opportunity cost',
        ],
        correctIndex: 1,
        explanation: 'Cutting recurring spend increases current investable surplus while simultaneously shrinking the target portfolio required for retirement.',
      },
    ],
  },
  {
    id: 'compound-interest',
    title: 'Compound Interest & Frequency Mechanics',
    topic: 'Compound Interest',
    readingMinutes: 6,
    summary: 'Understanding exponential growth, compounding frequency, Effective Annual Rate (EAR), and contribution timing.',
    keyFormula: 'FV = P(1 + r/n)^(n·t),  EAR = (1 + r/n)^n − 1',
    concepts: [
      'Simple interest grows linearly on initial principal only; compound interest earns interest on previously accumulated interest.',
      'Higher compounding frequency (quarterly, monthly, daily) raises the Effective Annual Rate (EAR), though gains diminish rapidly beyond monthly.',
      'Beginning-of-period contributions (annuity due) earn one extra period of compounding compared to end-of-period contributions.',
    ],
    workedExample: {
      scenario: '$10,000 invested at 8% nominal annual interest for 10 years, compounded monthly (n = 12).',
      steps: [
        'Periodic monthly rate = 0.08 / 12 = 0.0066667',
        'Total periods = 12 × 10 = 120 months',
        'FV = $10,000 × (1 + 0.08/12)^120 = $22,196.40',
        'Compare with Simple Interest: $10,000 × (1 + 0.08 × 10) = $18,000.00',
      ],
      result: '$22,196.40 ($4,196.40 more than simple interest)',
    },
    practicalChallenge: {
      prompt: 'In the Compound Interest Lab, compare $10,000 at 8% over 25 years across Simple, Annual, Monthly, and Daily modes.',
      targetWorkspace: 'compound-interest',
      hint: 'Notice how large the gap is between Simple and Annual vs. the tiny gap between Monthly and Daily.',
    },
    quiz: [
      {
        id: 'ci_q1',
        question: 'Which compounding frequency yields the highest Effective Annual Rate for a fixed 6% nominal rate?',
        options: ['Simple interest', 'Annual compounding', 'Quarterly compounding', 'Daily compounding'],
        correctIndex: 3,
        explanation: 'More frequent compounding (n = 365) increases EAR = (1 + r/n)^n − 1 toward the continuous limit e^r − 1.',
      },
      {
        id: 'ci_q2',
        question: 'Using the exact formula FV = P(1 + r)^t, what is $1,000 compounded annually at 10% for 2 years?',
        options: ['$1,200.00', '$1,210.00', '$1,220.00', '$1,100.00'],
        correctIndex: 1,
        explanation: 'Year 1 yields $1,100; Year 2 earns 10% on $1,100 ($110), totaling $1,210.00.',
      },
    ],
  },
  {
    id: 'inflation',
    title: 'Inflation & Real Purchasing Power',
    topic: 'Inflation',
    readingMinutes: 5,
    summary: 'Distinguishing nominal dollars from inflation-adjusted real purchasing power using the exact Fisher equation.',
    keyFormula: 'r_real = (1 + r_nominal) / (1 + i) − 1',
    concepts: [
      'Nominal balances can grow even while real purchasing power shrinks if returns lag inflation.',
      'The rough subtraction (nominal − inflation) overstates real return when inflation is elevated; use the exact Fisher ratio.',
      'Long-term expenses double roughly every 72 / inflation% years (e.g. ~24 years at 3% inflation).',
    ],
    workedExample: {
      scenario: 'An account earns 7.0% nominal return while inflation averages 3.0%.',
      steps: [
        'Exact Fisher formula: (1 + 0.07) / (1 + 0.03) − 1',
        '1.07 / 1.03 − 1 = 1.038835 − 1 = 3.8835%',
        'Rough subtraction gave 4.00%, overstating real growth by ~0.12% per year.',
      ],
      result: '3.88% exact real annual return',
    },
    practicalChallenge: {
      prompt: 'Open the Inflation Lab and test how $50,000 in cash behaves over 20 years at 3.2% vs 5.5% inflation.',
      targetWorkspace: 'inflation',
      hint: 'Switch between the historical sample presets to compare purchasing power loss.',
    },
    quiz: [
      {
        id: 'inf_q1',
        question: 'If nominal return is 8% and inflation is 4%, what is the exact real return?',
        options: ['4.00%', '3.85%', '4.16%', '12.00%'],
        correctIndex: 1,
        explanation: '(1.08 / 1.04) − 1 = 0.03846, or approximately 3.85%.',
      },
    ],
  },
  {
    id: 'diversification',
    title: 'Diversification & Correlation Mathematics',
    topic: 'Diversification',
    readingMinutes: 6,
    summary: 'Why combining imperfectly correlated assets lowers portfolio variance without necessarily reducing expected return equally.',
    keyFormula: 'σ_p = √(w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρ₁₂σ₁σ₂)',
    concepts: [
      'Expected portfolio return is strictly linear (the weighted average of asset returns).',
      'Portfolio volatility is sub-additive whenever correlation ρ < +1.0 — this mathematical property is the core of diversification.',
      'The Diversification Ratio (weighted average asset volatility divided by portfolio volatility) exceeds 1.0 when correlations are low.',
    ],
    workedExample: {
      scenario: 'Two assets each have 16% volatility, held 50/50, with correlation ρ = 0.20.',
      steps: [
        'Variance = 0.25(0.16²) + 0.25(0.16²) + 2(0.5)(0.5)(0.20)(0.16)(0.16)',
        'Variance = 0.0064 + 0.0064 + 0.00256 = 0.01536',
        'Volatility σ_p = √0.01536 = 12.39% (down from 16.0% standalone!)',
      ],
      result: '12.39% portfolio volatility (Diversification Ratio: 1.29)',
    },
    practicalChallenge: {
      prompt: 'In the Portfolio Simulator, lower the correlation between Equities and Bonds from +0.60 to 0.00 and observe portfolio volatility.',
      targetWorkspace: 'portfolio',
      hint: 'Expected return stays identical while volatility drops and Diversification Ratio rises.',
    },
    quiz: [
      {
        id: 'div_q1',
        question: 'When combining two risky assets, diversification reduces volatility relative to their weighted average volatility whenever correlation ρ is:',
        options: ['Exactly +1.0', 'Less than +1.0', 'Greater than +0.5', 'Only when ρ is negative'],
        correctIndex: 1,
        explanation: 'Any correlation strictly below +1.0 produces a portfolio standard deviation smaller than the weighted average of component volatilities.',
      },
    ],
  },
  {
    id: 'risk-return',
    title: 'Volatility, Drawdowns & Variance Drag',
    topic: 'Risk & Return',
    readingMinutes: 6,
    summary: 'Why arithmetic average return exceeds geometric compounded growth when volatility is present.',
    keyFormula: 'Geometric Return ≈ Arithmetic Return − (σ² / 2)',
    concepts: [
      'A -50% drawdown requires a +100% gain just to recover to even, illustrating asymmetric loss math.',
      'Higher volatility introduces "variance drag" (roughly σ²/2), widening the spread between mean and median simulated wealth.',
      'Monte Carlo percentiles (P10, P50, P90) reveal tail risks that single-line average-return calculators hide.',
    ],
    workedExample: {
      scenario: 'Asset A earns +10% then +10%; Asset B earns +40% then -20%. Both average +10% arithmetically.',
      steps: [
        'Asset A cumulative factor: 1.10 × 1.10 = 1.21 (+21.0% total)',
        'Asset B cumulative factor: 1.40 × 0.80 = 1.12 (+12.0% total)',
        'Volatile Asset B trails by 9 percentage points despite the same arithmetic mean.',
      ],
      result: 'Steady 10% beats volatile +40%/-20% by 9% cumulative',
    },
    practicalChallenge: {
