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
