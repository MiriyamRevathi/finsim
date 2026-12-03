import React, { useEffect, useRef, useState } from 'react';
import { Dices, Play } from 'lucide-react';
import { HistogramChart, MonteCarloFanChart } from '../components/charts/Charts';
import {
  AssumptionNote,
  Field,
  INPUT_CLS,
  MetricTile,
  Panel,
  PrimaryButton,
  SecondaryButton,
  SegmentedControl,
} from '../components/ui/Primitives';
import { formatCurrency } from '../engine/core/decimal';
import { runMonteCarloSimulation, type MonteCarloResult } from '../engine/monte-carlo';
import type {
  MonteCarloWorkerRequest,
  MonteCarloWorkerResponse,
} from '../engine/monte-carlo/monteCarlo.worker';
import { useFinSimStore } from '../store/useFinSimStore';
import type { MonteCarloConfig } from '../types/finance';

export function MonteCarloWorkspace() {
  const config = useFinSimStore((s) => s.monteCarloConfig);
  const updateConfig = useFinSimStore((s) => s.updateMonteCarloConfig);
  const prefs = useFinSimStore((s) => s.preferences);

  const fmt = (v: number, compact = false) => formatCurrency(v, prefs, { compact });

  const [result, setResult] = useState<MonteCarloResult | null>(null);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<'nominal' | 'real'>('nominal');
  const [showSamplePaths, setShowSamplePaths] = useState(true);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);

  const executeSimulation = (cfg: MonteCarloConfig) => {
    setRunning(true);
    setErrorMsg(null);
    const reqId = ++requestIdRef.current;

    if (workerRef.current) {
      const payload: MonteCarloWorkerRequest = { requestId: reqId, config: cfg };
      workerRef.current.postMessage(payload);
    } else {
      try {
        const res = runMonteCarloSimulation(cfg);
        setResult(res);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Simulation failed.');
      } finally {
        setRunning(false);
      }
    }
  };

  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(
        new URL('../engine/monte-carlo/monteCarlo.worker.ts', import.meta.url),
        { type: 'module' }
      );
      worker.onmessage = (event: MessageEvent<MonteCarloWorkerResponse>) => {
        if (event.data.requestId !== requestIdRef.current) return;
        if (event.data.error) {
          setErrorMsg(event.data.error);
        } else if (event.data.result) {
          setResult(event.data.result);
        }
        setRunning(false);
      };
      worker.onerror = () => {
        // Fallback to main thread if worker fails to load
        workerRef.current = null;
        try {
          setResult(runMonteCarloSimulation(useFinSimStore.getState().monteCarloConfig));
        } finally {
          setRunning(false);
        }
      };
      workerRef.current = worker;
    } catch {
      workerRef.current = null;
    }

    executeSimulation(useFinSimStore.getState().monteCarloConfig);

    return () => {
      worker?.terminate();
      workerRef.current = null;
    };
  }, []);

  const setNum = (key: keyof MonteCarloConfig, raw: string, min = 0, max = 1e9) => {
    const num = Number(raw);
    if (Number.isFinite(num)) {
      updateConfig({ [key]: Math.max(min, Math.min(max, num)) } as Partial<MonteCarloConfig>);
    }
  };

  const activePercentiles =
    result && displayMode === 'real' ? result.yearlyPercentilesReal : result?.yearlyPercentiles ?? [];

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricTile
          label="Median Outcome (P50)"
          value={result ? fmt(displayMode === 'real' ? result.medianReal : result.medianNominal) : '—'}
          subtext={
            result
              ? `Mean nominal: ${fmt(result.meanNominal, true)} · Seed #${result.seed}`
              : 'Computing...'
          }
          tone="accent"
        />
        <MetricTile
          label="Target Probability"
          value={result ? `${result.probabilityOfTargetPct.toFixed(1)}%` : '—'}
          subtext={`Simulated paths ≥ ${fmt(config.targetAmount, true)}`}
          tone={
            result && result.probabilityOfTargetPct >= 70
              ? 'positive'
              : result && result.probabilityOfTargetPct >= 45
              ? 'warning'
              : 'negative'
          }
        />
        <MetricTile
          label="Downside 10th Percentile (P10)"
          value={
            result
              ? fmt(
                  displayMode === 'real'
                    ? result.yearlyPercentilesReal[result.yearlyPercentilesReal.length - 1]?.p10 ?? 0
                    : result.p10Nominal
                )
              : '—'
          }
          subtext={result ? `Worst simulated path: ${fmt(result.worstOutcome, true)}` : ''}
          tone="negative"
        />
        <MetricTile
          label="Upside 90th Percentile (P90)"
          value={
            result
              ? fmt(
                  displayMode === 'real'
                    ? result.yearlyPercentilesReal[result.yearlyPercentilesReal.length - 1]?.p90 ?? 0
                    : result.p90Nominal
                )
              : '—'
          }
          subtext={result ? `Best simulated path: ${fmt(result.bestOutcome, true)}` : ''}
          tone="positive"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Controls Panel */}
        <Panel
          className="xl:col-span-4"
          title="Simulation Parameters"
          subtitle="Executed asynchronously inside a browser Web Worker"
        >
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Simulations (Paths)">
                <input
                  type="number"
                  min="100"
                  max="10000"
                  step="500"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.simulations}
                  onChange={(e) => setNum('simulations', e.target.value, 100, 10000)}
                />
              </Field>
              <Field label="Horizon (Years)">
                <input
                  type="number"
                  min="1"
                  max="50"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.horizonYears}
                  onChange={(e) => setNum('horizonYears', e.target.value, 1, 50)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`Initial Value (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.initialValue}
                  onChange={(e) => setNum('initialValue', e.target.value, 0, 1e10)}
                />
              </Field>
              <Field label={`Monthly Contrib (${prefs.currencySymbol})`}>
                <input
                  type="number"
                  min="0"
                  step="100"
                  className={`${INPUT_CLS} font-mono text-xs`}
                  value={config.monthlyContribution}
