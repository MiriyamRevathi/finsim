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
      prompt: 'In the Monte Carlo Lab, keep Expected Return at 7% and raise Volatility from 8% to 22% with the same seed.',
      targetWorkspace: 'monte-carlo',
      hint: 'Watch the P50 median wealth drop and the P10 downside fall sharply as variance drag increases.',
    },
    quiz: [
      {
        id: 'rr_q1',
        question: 'If a portfolio drops 25% in Year 1, what return is required in Year 2 to return to the starting balance?',
        options: ['25.0%', '30.0%', '33.33%', '50.0%'],
        correctIndex: 2,
        explanation: 'After falling from 100 to 75, regaining 25 requires 25 / 75 = +33.33%.',
      },
    ],
  },
  {
    id: 'asset-allocation',
    title: 'Strategic Asset Allocation & Rebalancing',
    topic: 'Asset Allocation',
    readingMinutes: 5,
    summary: 'Aligning equity, fixed-income, and cash weights with investment horizon and preventing allocation drift.',
    keyFormula: 'E[R_p] = Σ (w_i · r_i),  where Σ w_i = 1',
    concepts: [
      'Asset mix typically drives the majority of long-term portfolio volatility and drawdown profile.',
      'Without rebalancing, higher-return assets grow into a larger share over time, unintentionally raising portfolio risk.',
      'Periodic rebalancing enforces a disciplined rule: trim overweight sleeves and replenish underweight sleeves.',
    ],
    workedExample: {
      scenario: 'A 60/40 equity/bond portfolio drifts over 15 years at 8% equity and 4% bond returns.',
      steps: [
        '$60k equities grows to $60k × 1.08^15 = $190.3k',
        '$40k bonds grows to $40k × 1.04^15 = $72.0k',
        'Without rebalancing, equity weight drifts from 60% up to 72.5%.',
      ],
      result: 'Equity share drifts +12.5 percentage points if left unrebalanced',
    },
    practicalChallenge: {
      prompt: 'Inspect the Ending Drifted Weights table inside the Portfolio Simulator across a 20-year horizon.',
      targetWorkspace: 'portfolio',
      hint: 'Compare the Core Global 70/30 preset against the Capital Preservation 40/60 preset.',
    },
    quiz: [
      {
        id: 'aa_q1',
        question: 'What is the primary risk-management purpose of periodic portfolio rebalancing?',
        options: [
          'Guaranteeing higher returns every calendar year',
          'Maintaining target risk exposure by preventing higher-volatility assets from dominating weights',
          'Eliminating all investment fees',
          'Predicting short-term interest rate changes',
        ],
        correctIndex: 1,
        explanation: 'Rebalancing keeps portfolio risk aligned with the investor’s intended allocation rather than letting drift dictate risk.',
      },
    ],
  },
  {
    id: 'loan-amortization',
    title: 'Loan Amortization & Extra Principal Impact',
    topic: 'Loan Amortization',
    readingMinutes: 6,
    summary: 'How level-payment loans split each installment between interest and principal, and why early extra payments save disproportionate interest.',
    keyFormula: 'EMI = P · i · (1+i)^n / ((1+i)^n − 1)',
    concepts: [
      'Early loan payments are heavily interest-weighted because interest accrues on the full remaining principal.',
      'Extra principal payments reduce the balance immediately, preventing future interest from compounding on that slice for every remaining period.',
      'A 0% interest loan reduces cleanly to the boundary case EMI = P / n.',
    ],
    workedExample: {
      scenario: '$200,000 mortgage at 6.0% APR for 30 years (360 monthly periods).',
      steps: [
        'Monthly rate i = 0.06 / 12 = 0.005',
        'EMI = 200,000 × 0.005 × 1.005^360 / (1.005^360 − 1) = $1,199.10',
        'Month 1 interest = $200,000 × 0.005 = $1,000.00; principal = $199.10',
        'Adding $200/month extra saves over $69,000 in lifetime interest and trims ~8 years.',
      ],
      result: '$1,199.10/month baseline EMI; $200 extra saves ~8 years',
    },
    practicalChallenge: {
      prompt: 'Open the Loan & EMI Calculator, load the Home Mortgage model, and test adding $250/month extra payment.',
      targetWorkspace: 'loans',
      hint: 'Check the Interest Saved and Years Saved cards immediately above the amortization schedule.',
    },
    quiz: [
      {
        id: 'la_q1',
        question: 'On a standard fixed-rate amortizing loan, what happens to the interest share of each payment over time?',
        options: [
          'It stays constant every month',
          'It starts high and declines each period as remaining principal shrinks',
          'It starts low and increases near payoff',
          'It only changes if you make extra payments',
        ],
        correctIndex: 1,
        explanation: 'Because interest is computed on the declining unpaid balance, each subsequent payment directs more money toward principal.',
      },
    ],
  },
  {
    id: 'debt-management',
    title: 'Debt Snowball vs. Debt Avalanche',
    topic: 'Debt Management',
    readingMinutes: 5,
    summary: 'Comparing mathematically optimal interest minimization (Avalanche) against behavioral quick-win payoff ordering (Snowball).',
    keyFormula: 'Monthly Rollover Budget = Σ(Minimums) + Extra Payment',
    concepts: [
      'Both strategies pay minimums on every debt and roll freed minimums from paid-off accounts into the next target debt.',
      'Debt Avalanche targets the highest APR first, minimizing total interest paid mathematically.',
      'Debt Snowball targets the smallest balance first, closing individual accounts sooner for psychological momentum.',
    ],
    workedExample: {
      scenario: 'Card A: $2,000 at 20% APR; Loan B: $8,000 at 6% APR; Extra budget $250/mo.',
      steps: [
        'Here Card A has both the highest APR and smallest balance, so Snowball and Avalanche agree.',
        'When a large debt has a higher APR than a small debt, Avalanche saves extra interest while Snowball closes the small balance first.',
      ],
      result: 'Avalanche never pays more interest than Snowball under constant fixed monthly budget',
    },
    practicalChallenge: {
      prompt: 'In Debt Management Studio, add a large high-APR debt and compare total interest between Snowball and Avalanche.',
      targetWorkspace: 'debt',
      hint: 'Increase the Extra Monthly Payment slider to see how strongly extra cash accelerates debt freedom.',
    },
    quiz: [
      {
        id: 'dm_q1',
        question: 'Which debt repayment method mathematically minimizes total lifetime interest paid?',
        options: ['Debt Snowball', 'Debt Avalanche', 'Paying minimums only', 'Splitting extra cash evenly'],
        correctIndex: 1,
        explanation: 'Directing every surplus dollar to the highest interest rate (Avalanche) eliminates the fastest-compounding interest first.',
      },
    ],
  },
  {
    id: 'retirement',
    title: 'Retirement Corpus & Drawdown Sustainability',
    topic: 'Retirement Planning',
    readingMinutes: 7,
    summary: 'Linking pre-retirement compounding with inflation-indexed retirement withdrawals and longevity horizon.',
    keyFormula: 'Required Corpus = Σ [ E₁(1 + i)^t / (1 + r_post)^t ]',
    concepts: [
      'Retirement planning spans two phases: accumulation (saving + compounding) and decumulation (inflation-adjusted withdrawals).',
      'Ignoring inflation during a 30-year retirement drastically underestimates required late-life nominal withdrawals.',
      'Small shifts in retirement age (+2 to +3 years) compound powerfully because they add contribution years while shortening drawdown years.',
    ],
    workedExample: {
      scenario: 'Target spending is $4,000/month ($48,000/yr) in today’s dollars, 25 years away, at 3% inflation.',
      steps: [
        'First-year nominal spending at retirement = $48,000 × 1.03^25 = $100,501/yr',
        'Funding 30 years of inflation-indexed withdrawals at 4.5% post-retirement return requires ~$2.48M nominal (~$1.18M in today’s dollars).',
      ],
      result: 'Inflation more than doubles nominal first-year retirement spending over 25 years',
    },
    practicalChallenge: {
      prompt: 'In the Retirement Planning Lab, compare retiring at age 60 vs age 65 and examine the Required Monthly Contribution.',
      targetWorkspace: 'retirement',
      hint: 'Review the Alternative Scenarios table at the bottom of the Retirement Lab.',
    },
    quiz: [
      {
        id: 'ret_q1',
        question: 'Why does delaying retirement by 3 years often dramatically improve corpus sustainability?',
        options: [
          'Inflation drops to zero after age 62',
          'It adds 3 more years of contributions and compounding while reducing drawdown duration by 3 years',
          'Post-retirement taxes disappear',
          'Portfolio volatility becomes zero',
        ],
        correctIndex: 1,
        explanation: 'Delaying retirement improves both sides of the equation simultaneously: larger ending corpus and fewer years of withdrawals.',
      },
    ],
  },
  {
    id: 'portfolio-simulation',
    title: 'Monte Carlo Simulation & Sequence Risk',
    topic: 'Portfolio Simulation',
    readingMinutes: 6,
    summary: 'How stochastic simulation models uncertainty, why reproducible seeds matter, and what percentile ranges actually tell you.',
    keyFormula: 'S_{t+Δt} = S_t · exp((μ − ½σ²)Δt + σ√Δt · Z)',
    concepts: [
      'Monte Carlo simulation runs thousands of randomized return paths drawn from an assumed distribution rather than assuming one smooth average return.',
      'Percentiles summarize the outcome spread: P10 represents a severe downside case (only 10% of simulated paths ended worse), while P50 is the median.',
      'Reproducible PRNG seeds allow fair A/B testing when changing contributions, fees, or allocation without random noise confounding the comparison.',
    ],
    workedExample: {
      scenario: '2,000 simulated 20-year paths with 7% expected return and 15% volatility.',
      steps: [
        'Each month draws a standard normal Z via Box-Muller transform from a seeded Mulberry32 generator.',
        'Sorting all 2,000 terminal values yields P10, P25, P50, P75, and P90 bands.',
        'Target probability is simply (paths ≥ target) / total paths.',
      ],
      result: 'Reproducible probability distribution under explicit return/volatility assumptions',
    },
    practicalChallenge: {
      prompt: 'Run the Monte Carlo Lab with seed 20261126, note P50 and Target Probability, then add $250/month contribution with the exact same seed.',
      targetWorkspace: 'monte-carlo',
      hint: 'Keeping the seed constant isolates the exact impact of your contribution change.',
    },
    quiz: [
      {
        id: 'mc_q1',
        question: 'What does a P10 outcome of $420,000 mean in a Monte Carlo simulation?',
        options: [
          'There is a guaranteed minimum balance of $420,000',
          '10% of simulated paths ended at or below $420,000, and 90% ended above it under the model assumptions',
          'The average return was 10%',
          'Only 10 paths were simulated',
        ],
        correctIndex: 1,
        explanation: 'The 10th percentile marks the lower-tail boundary where 10% of simulated runs finished at or below that figure.',
      },
    ],
  },
];
