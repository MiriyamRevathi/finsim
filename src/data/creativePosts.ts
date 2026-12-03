import type { WorkspaceId } from '../types/finance';

export type PostCategory =
  | 'All'
  | 'Compounding'
  | 'Risk & Simulation'
  | 'Portfolio Strategy'
  | 'Purchasing Power';

export interface CreativePost {
  id: string;
  title: string;
  category: Exclude<PostCategory, 'All'>;
  author: string;
  publishedDate: string;
  readMinutes: number;
  summary: string;
  keyInsight: string;
  formulaPreview: string;
  imagePath: string;
  imageAlt: string;
  accentHex: string;
  targetWorkspace: WorkspaceId;
  ctaLabel: string;
  featured?: boolean;
}

export const CREATIVE_POSTS: CreativePost[] = [
  {
    id: 'post-compounding-prism',
    title: 'Why Monthly Compounding Diverges From Simple Interest After Year Ten',
    category: 'Compounding',
    author: 'FinSim Quantitative Desk',
    publishedDate: 'Nov 2026',
    readMinutes: 5,
    summary:
      'Visualizing the inflection point where earned interest begins contributing more annual growth than your recurring monthly deposits—and why small expense ratio fees quietly flatten the curve.',
    keyInsight: '$10,000 at 8% over 20 years grows to $49,268 monthly vs. $26,000 simple (+89% extra)',
    formulaPreview: 'FV = P(1 + r/n)^(n·t)',
    imagePath: '/src/assets/images/post_compounding_prism_1795754001588.jpg',
    imageAlt: 'Ascending translucent violet, magenta, and emerald crystal prism steps representing exponential compounding',
    accentHex: '#7C3AED',
    targetWorkspace: 'compound-interest',
    ctaLabel: 'Open Compound Lab',
    featured: true,
  },
  {
    id: 'post-montecarlo-waves',
    title: 'Reading P10 Downside Tails: Beyond Single-Line Average Return Forecasts',
    category: 'Risk & Simulation',
    author: 'Stochastic Modeling Studio',
    publishedDate: 'Nov 2026',
    readMinutes: 6,
    summary:
      'Deterministic averages hide sequence-of-returns risk. Run 2,000+ seeded log-normal trajectories in a dedicated Web Worker to compare median outcomes against severe P10 downside stress cases.',
    keyInsight: 'Variance drag (−½σ²) separates arithmetic averages from median compounded wealth',
    formulaPreview: 'S_{t+Δt} = S_t · exp((μ − ½σ²)Δt + σ√Δt·Z)',
    imagePath: '/src/assets/images/post_montecarlo_waves_1795754001683.jpg',
    imageAlt: 'Layered vibrant violet, coral, amber, and emerald ribbons evoking Monte Carlo probability fan curves',
    accentHex: '#D946EF',
    targetWorkspace: 'monte-carlo',
    ctaLabel: 'Launch Monte Carlo Lab',
  },
  {
    id: 'post-portfolio-balance',
    title: 'Correlation Architecture: Lowering Volatility Without Sacrificing Expected Return',
    category: 'Portfolio Strategy',
    author: 'Allocation Research Lab',
    publishedDate: 'Oct 2026',
    readMinutes: 6,
    summary:
      'Portfolio expected return scales linearly with weights, yet portfolio volatility bends downward whenever pairwise correlations fall below +1.0. Inspect your covariance matrix and drift live.',
    keyInsight: 'Pairing 16%-vol assets at ρ = 0.20 drops combined portfolio volatility to 12.39%',
    formulaPreview: 'σ_p = √(wᵀ Σ w)',
    imagePath: '/src/assets/images/post_portfolio_sculpture_1795754003112.jpg',
    imageAlt: 'Balanced kinetic mobile of violet, coral, emerald, and gold spheres symbolizing portfolio diversification',
    accentHex: '#10B981',
    targetWorkspace: 'portfolio',
    ctaLabel: 'Open Portfolio Simulator',
  },
  {
    id: 'post-inflation-hourglass',
    title: 'The Fisher Equation & Silent Cash Erosion Across a 25-Year Horizon',
    category: 'Purchasing Power',
    author: 'Macro Mathematics Notes',
    publishedDate: 'Oct 2026',
    readMinutes: 4,
    summary:
      'A 3.2% average inflation regime cuts uninvested cash purchasing power nearly in half over two decades. Compare nominal growth curves against real today-dollar purchasing power.',
    keyInsight: 'At 3.2% inflation, $50,000 today requires $93,878 nominal in 20 years to match',
    formulaPreview: 'r_real = (1 + r_nom)/(1 + i) − 1',
    imagePath: '/src/assets/images/post_inflation_hourglass_1795754002801.jpg',
    imageAlt: 'Vibrant violet glass hourglass filled with amber sand symbolizing inflation and purchasing power over time',
    accentHex: '#F59E0B',
    targetWorkspace: 'inflation',
    ctaLabel: 'Explore Inflation Lab',
  },
  {
    id: 'post-debt-avalanche',
    title: 'Avalanche vs. Snowball: Quantifying Every Dollar Saved by APR Ordering',
    category: 'Purchasing Power',
    author: 'Liability Engineering Group',
    publishedDate: 'Oct 2026',
    readMinutes: 5,
    summary:
      'Rollover repayment plans turn closed balances into accelerating momentum. Compare mathematically optimal highest-APR Avalanche targeting against quick-win Snowball payoff timelines.',
    keyInsight: 'Adding $300/month extra with rollover payments can cut years off multi-debt interest',
    formulaPreview: 'Budget = Σ(Minimums) + Extra Rollover',
    imagePath: '/src/assets/images/post_compounding_prism_1795754001588.jpg',
    imageAlt: 'Vibrant crystal step geometry illustrating accelerated debt elimination',
    accentHex: '#F43F5E',
    targetWorkspace: 'debt',
    ctaLabel: 'Open Debt Studio',
  },
  {
    id: 'post-retirement-drawdown',
    title: 'Engineering a 30-Year Inflation-Indexed Retirement Drawdown Plan',
    category: 'Risk & Simulation',
    author: 'Lifecycle Planning Desk',
    publishedDate: 'Sep 2026',
    readMinutes: 7,
    summary:
      'Bridging accumulation and decumulation requires modeling escalating nominal living costs alongside conservative post-retirement yields. Stress-test retiring two years earlier or three years later.',
    keyInsight: 'Delaying retirement 3 years adds compounding years while shortening drawdown duration',
    formulaPreview: 'Corpus = Σ [ E₁(1+i)^t / (1+r_post)^t ]',
    imagePath: '/src/assets/images/post_montecarlo_waves_1795754001683.jpg',
    imageAlt: 'Vibrant ribbon curves illustrating long-horizon retirement accumulation and drawdown paths',
    accentHex: '#7C3AED',
    targetWorkspace: 'retirement',
    ctaLabel: 'Open Retirement Lab',
  },
];

export const HERO_ARTWORK_PATH = '/src/assets/images/hero_finsim_editorial_1795754000285.jpg';
