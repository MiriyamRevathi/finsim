import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import {
  CREATIVE_POSTS,
  HERO_ARTWORK_PATH,
  type CreativePost,
  type PostCategory,
} from '../../data/creativePosts';
import type { WorkspaceId } from '../../types/finance';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';

interface LandingPageProps {
  onRequestEnter: (workspace: WorkspaceId, label: string) => void;
}

const POST_CATEGORIES: PostCategory[] = [
  'All',
  'Compounding',
  'Risk & Simulation',
  'Portfolio Strategy',
  'Purchasing Power',
];

const LAB_CHAPTERS: Array<{
  num: string;
  title: string;
  summary: string;
  metric: string;
  workspace: WorkspaceId;
  accent: string;
}> = [
  {
    num: '01.',
    title: 'Personal Budgets, Cash Flow & Net Worth Ledger',
    summary:
      'Track monthly and annual budgets, CSV-backed transactions, recurring obligations, savings goals, and valuation-labeled net worth snapshots locally.',
    metric: 'Decimal.js exact half-up ledger math',
    workspace: 'dashboard',
    accent: '#7C3AED',
  },
  {
    num: '02.',
    title: 'Compound Interest & Investment Growth Engineering',
    summary:
      'Compare simple, annual, quarterly, monthly, and daily compounding alongside fee drag, contribution timing, and inflation-adjusted real purchasing power.',
    metric: '5 compounding modes + Fisher real return',
    workspace: 'investments',
    accent: '#D946EF',
  },
  {
    num: '03.',
    title: 'Covariance Portfolio & Web Worker Monte Carlo Lab',
    summary:
      'Construct custom multi-asset weights with editable pairwise correlations, then stress-test up to 10,000 reproducible seeded GBM paths off the main thread.',
    metric: 'Mulberry32 seeded PRNG + P10–P90 fan chart',
    workspace: 'monte-carlo',
    accent: '#10B981',
  },
  {
    num: '04.',
    title: 'Loan Amortization, Debt Strategy & Retirement Planning',
    summary:
      'Model zero-interest loans, extra principal prepayments, Avalanche vs. Snowball debt elimination, and inflation-indexed 30-year retirement drawdowns.',
    metric: 'Full schedule CSV & print-ready reports',
    workspace: 'loans',
    accent: '#F43F5E',
  },
];

function EditorialImage({
  src,
  alt,
  accentHex,
  className = '',
}: {
  src: string;
  alt: string;
  accentHex: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center p-6 ${className}`}
        style={{
          background: `linear-gradient(135deg, ${accentHex}22 0%, #F4EEFF 100%)`,
        }}
      >
        <span className="font-display text-sm font-semibold text-[#1E1338] text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({ onRequestEnter }: LandingPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<PostCategory>('All');
  const [activePostPreview, setActivePostPreview] = useState<CreativePost | null>(null);

  const visiblePosts =
    selectedCategory === 'All'
      ? CREATIVE_POSTS
      : CREATIVE_POSTS.filter((p) => p.category === selectedCategory);

  const featuredPost = visiblePosts[0];
  const secondaryPosts = visiblePosts.slice(1);

  return (
    <div className="min-h-screen bg-[#FAF7FF] text-[#1E1338]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E7DCFA]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#7C3AED] whitespace-nowrap shrink-0"
          >
            FinSim
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B5B8A]">
            <a
              href="#posts"
              className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
            >
              Creative Posts
            </a>
            <a
              href="#labs"
              className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
            >
              Simulation Labs
            </a>
            <a
              href="#methodology"
              className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <button
              type="button"
              onClick={() => onRequestEnter('education', 'Financial Education Lab')}
              className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Curriculum
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <PrimaryButton onClick={() => onRequestEnter('dashboard', 'FinSim Home Dashboard')}>
              Sign In & Enter Lab
            </PrimaryButton>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Hero Section: 2-Column Editorial Split with items-stretch */}
        <section className="py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-semibold text-[#D946EF] tracking-wide mb-3">
                Personal Finance Engineering & Quantitative Simulation Lab
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#1E1338] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
              >
                Model wealth, risk, and cash flow with transparent math.
              </h1>
              <p className="mt-5 text-base text-[#564873] leading-relaxed max-w-xl">
                Explore curated financial engineering posts below, then sign in locally to enter 18 interactive workspaces—from zero-drift personal budgeting and loan schedules to covariance portfolios and Web Worker Monte Carlo simulations.
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <PrimaryButton
                  className="px-6 py-3 text-sm"
                  onClick={() => onRequestEnter('dashboard', 'FinSim Home Dashboard')}
                >
                  Enter Financial Lab <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
                <a
                  href="#posts"
                  className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-medium text-[#1E1338] bg-white hover:bg-[#F4EEFF] border border-[#E7DCFA] rounded-lg transition-colors whitespace-nowrap"
                >
                  Browse Creative Posts
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B5B8A]">
                <span>Local-first IndexedDB storage</span>
                <span aria-hidden="true">·</span>
                <span>Zero external APIs</span>
                <span aria-hidden="true">·</span>
                <span>Educational modeling tool</span>
              </div>
            </div>
          </div>

          {/* Dominant Visual Focal Anchor */}
          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-[#E7DCFA] bg-white">
              <EditorialImage
                src={HERO_ARTWORK_PATH}
                alt="Vibrant optical glass prisms refracting electric violet, magenta, coral, and gold trajectories representing quantitative finance"
                accentHex="#7C3AED"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Proof / Specification Strip Below Hero */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-14 border-b border-[#E7DCFA]">
          {[
            { value: '18', label: 'Interactive Workspaces', sub: 'Budgets, loans, Monte Carlo & more', accent: '#7C3AED' },
            { value: '10,000', label: 'Seeded Stochastic Paths', sub: 'Web Worker Mulberry32 GBM engine', accent: '#D946EF' },
            { value: '28-Digit', label: 'Decimal.js Arithmetic', sub: 'Explicit half-up currency rounding', accent: '#10B981' },
            { value: '100%', label: 'Browser-Local Privacy', sub: 'Salted PBKDF2 sign-in + IndexedDB', accent: '#F43F5E' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-[#E7DCFA] rounded-xl p-5"
            >
              <p
                className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold tracking-tight"
                style={{ color: stat.accent }}
              >
                {stat.value}
              </p>
              <p className="font-display text-sm font-semibold text-[#1E1338] mt-1.5">
                {stat.label}
              </p>
              <p className="text-xs text-[#6B5B8A] mt-0.5">{stat.sub}</p>
            </div>
          ))}
        </section>

        {/* Creative Posts Editorial Showcase */}
        <section id="posts" className="py-14 lg:py-16 border-b border-[#E7DCFA]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#7C3AED] mb-1.5">
                Featured Research & Creative Dispatches
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1338] tracking-tight">
                Creative Finance Posts
              </h2>
              <p className="text-sm text-[#6B5B8A] mt-1.5 max-w-2xl">
                Every post pairs visual storytelling with a live FinSim mathematical model. Click any post to inspect its formula or sign in to launch its interactive simulation workspace.
              </p>
            </div>

            {/* Functional Interactive Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4EEFF] border border-[#E7DCFA] rounded-lg self-start">
              {POST_CATEGORIES.map((cat) => {
                const active = cat === selectedCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#7C3AED] text-white'
                        : 'text-[#6B5B8A] hover:text-[#1E1338]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lead Asymmetric Featured Post */}
          {featuredPost && (
            <article className="bg-white border border-[#E7DCFA] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch mb-8">
              <div className="lg:col-span-6 min-h-[240px] sm:min-h-[320px]">
                <EditorialImage
                  src={featuredPost.imagePath}
                  alt={featuredPost.imageAlt}
                  accentHex={featuredPost.accentHex}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B8A] mb-3">
                    <span className="font-semibold" style={{ color: featuredPost.accentHex }}>
                      {featuredPost.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredPost.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredPost.publishedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredPost.readMinutes} min read</span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1E1338] tracking-tight leading-snug">
                    {featuredPost.title}
                  </h3>

                  <p className="text-sm text-[#564873] leading-relaxed mt-3">
                    {featuredPost.summary}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#E7DCFA] space-y-1.5">
                    <p className="font-mono text-xs font-medium text-[#7C3AED]">
                      {featuredPost.formulaPreview}
                    </p>
                    <p className="text-xs font-medium text-[#047857]">
                      {featuredPost.keyInsight}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <PrimaryButton
                    onClick={() =>
                      onRequestEnter(featuredPost.targetWorkspace, featuredPost.ctaLabel)
                    }
                  >
                    <Lock className="w-3.5 h-3.5" /> {featuredPost.ctaLabel}
                  </PrimaryButton>
                  <SecondaryButton onClick={() => setActivePostPreview(featuredPost)}>
                    Quick Preview
                  </SecondaryButton>
                </div>
              </div>
            </article>
          )}

          {/* Secondary Creative Posts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {secondaryPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E7DCFA] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#C4B5FD] transition-colors"
              >
                <div>
                  <div className="aspect-4/3 w-full overflow-hidden border-b border-[#E7DCFA]">
                    <EditorialImage
                      src={post.imagePath}
                      alt={post.imageAlt}
                      accentHex={post.accentHex}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B5B8A] mb-2.5">
                      <span className="font-semibold" style={{ color: post.accentHex }}>
                        {post.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{post.publishedDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.readMinutes} min read</span>
                    </div>

                    <h3 className="font-display text-base font-bold text-[#1E1338] leading-snug">
                      {post.title}
                    </h3>

                    <p className="text-xs text-[#564873] leading-relaxed mt-2.5">
                      {post.summary}
                    </p>

                    <p className="font-mono text-[11px] text-[#7C3AED] mt-4 pt-3 border-t border-[#E7DCFA]">
                      {post.formulaPreview}
                    </p>
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onRequestEnter(post.targetWorkspace, post.ctaLabel)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] hover:text-[#6D28D9] cursor-pointer whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" /> {post.ctaLabel}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePostPreview(post)}
                    className="text-xs text-[#6B5B8A] hover:text-[#1E1338] cursor-pointer whitespace-nowrap"
                  >
                    Preview
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Numbered Simulation Labs Section */}
        <section id="labs" className="py-14 lg:py-16 border-b border-[#E7DCFA]">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#D946EF] mb-1.5">
              Interactive Architecture
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1338] tracking-tight">
              Four quantitative suites inside one local workspace
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {LAB_CHAPTERS.map((chap) => (
              <div
                key={chap.num}
                className="bg-white border border-[#E7DCFA] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <span
                      className="font-display text-lg font-bold"
                      style={{ color: chap.accent }}
                    >
                      {chap.num}
                    </span>
                    <span className="font-mono text-[11px] text-[#6B5B8A]">{chap.metric}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1E1338]">{chap.title}</h3>
                  <p className="text-sm text-[#564873] leading-relaxed mt-2">{chap.summary}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E7DCFA]">
                  <button
                    type="button"
                    onClick={() => onRequestEnter(chap.workspace, chap.title)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] hover:text-[#6D28D9] cursor-pointer"
                  >
                    Sign in to enter suite <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Methodology & Conversion Band */}
        <section id="methodology" className="py-14 lg:py-16">
          <div className="bg-white border border-[#E7DCFA] rounded-2xl p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#047857] mb-2">
                Transparent Calculation Engine
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1E1338] tracking-tight">
                Ready to run your own personal finance simulations?
              </h2>
              <p className="text-sm text-[#564873] leading-relaxed mt-2.5">
                Sign in or create a local profile in seconds. Every calculation executes directly in your browser with documented mathematical assumptions, reproducible random seeds, and full CSV/JSON portability.
              </p>
            </div>
            <div className="shrink-0">
              <PrimaryButton
                className="px-6 py-3 text-sm"
                onClick={() => onRequestEnter('dashboard', 'FinSim Home Dashboard')}
              >
                Sign In to Enter FinSim <ArrowRight className="w-4 h-4" />
              </PrimaryButton>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E7DCFA] bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B5B8A]">
          <div>
            <span className="font-display font-bold text-[#7C3AED] mr-3">FinSim</span>
            <span>Personal Finance Engineering Lab · Educational modeling platform, not regulated financial advice.</span>
          </div>
          <button
            type="button"
            onClick={() => onRequestEnter('dashboard', 'FinSim Home Dashboard')}
            className="font-medium text-[#7C3AED] hover:underline cursor-pointer whitespace-nowrap"
          >
            Sign In
          </button>
        </div>
      </footer>

      {/* Creative Post Preview Drawer/Modal (Gated CTA to enter live simulator) */}
      {activePostPreview && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#1E1338]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activePostPreview.title}
          onClick={() => setActivePostPreview(null)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#E7DCFA] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-16/9 w-full overflow-hidden border-b border-[#E7DCFA]">
              <EditorialImage
                src={activePostPreview.imagePath}
                alt={activePostPreview.imageAlt}
                accentHex={activePostPreview.accentHex}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B8A]">
                <span className="font-semibold" style={{ color: activePostPreview.accentHex }}>
                  {activePostPreview.category}
                </span>
                <span>·</span>
                <span>{activePostPreview.author}</span>
                <span>·</span>
                <span>{activePostPreview.publishedDate}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#1E1338] leading-snug">
                {activePostPreview.title}
              </h3>
              <p className="text-sm text-[#564873] leading-relaxed">
                {activePostPreview.summary}
              </p>
              <div className="p-4 rounded-xl bg-[#FAF7FF] border border-[#E7DCFA] space-y-1.5">
                <p className="text-[11px] font-semibold text-[#6B5B8A]">Underlying Equation</p>
                <p className="font-mono text-sm font-medium text-[#7C3AED]">
                  {activePostPreview.formulaPreview}
                </p>
                <p className="text-xs font-medium text-[#047857] pt-1">
                  {activePostPreview.keyInsight}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <SecondaryButton onClick={() => setActivePostPreview(null)}>
                  Close Preview
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => {
                    const target = activePostPreview;
                    setActivePostPreview(null);
                    onRequestEnter(target.targetWorkspace, target.ctaLabel);
                  }}
                >
                  <Lock className="w-3.5 h-3.5" /> Sign In & {activePostPreview.ctaLabel}
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
