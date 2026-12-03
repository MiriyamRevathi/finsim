import React, { useEffect, useRef, useState } from 'react';
import type { HistogramBin, MonteCarloYearPercentiles } from '../../engine/monte-carlo';
import { CHART_PALETTE } from '../ui/Primitives';

export interface LineSeries {
  id: string;
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
  fillArea?: boolean;
}

export function LineAreaChart({
  labels,
  series,
  height = 280,
  formatY,
  formatTooltip,
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  formatY: (val: number) => string;
  formatTooltip?: (val: number) => string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgWidth = 760;
  const padL = 72;
  const padR = 20;
  const padT = 16;
  const padB = 34;
  const innerW = svgWidth - padL - padR;
  const innerH = height - padT - padB;

  const allVals = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
  const rawMin = allVals.length ? Math.min(0, ...allVals) : 0;
  const rawMax = allVals.length ? Math.max(...allVals) : 100;
  const span = rawMax - rawMin || 1;
  const yMin = rawMin;
  const yMax = rawMax + span * 0.08;
  const ySpan = yMax - yMin || 1;

  const count = labels.length;
  const xFor = (i: number) => (count <= 1 ? padL : padL + (i / (count - 1)) * innerW);
  const yFor = (val: number) => padT + innerH - ((val - yMin) / ySpan) * innerH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * ySpan);
  const xStep = Math.max(1, Math.ceil(count / 7));

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mb-3 text-xs text-[#81798F]">
        {series.map((s) => (
          <div key={s.id} className="inline-flex items-center gap-2">
            <span
              className="inline-block w-3 h-0.5 rounded-full"
              style={{
                backgroundColor: s.color,
                borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
              }}
            />
            <span className="text-[#29243A] font-medium">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick, idx) => {
            const y = yFor(tick);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgWidth - padR}
                  y2={y}
                  stroke="#EAE4F3"
                  strokeWidth="1"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#81798F] text-[11px] font-mono"
                >
                  {formatY(tick)}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {labels.map((lbl, i) => {
            if (i % xStep !== 0 && i !== count - 1) return null;
            return (
              <text
                key={i}
                x={xFor(i)}
                y={height - 10}
                textAnchor="middle"
                className="fill-[#81798F] text-[11px] font-mono"
              >
                {lbl}
              </text>
            );
          })}

          {/* Area fills */}
          {series.map((s) => {
            if (!s.fillArea || s.values.length < 2) return null;
            const linePath = s.values
              .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`)
              .join(' ');
            const areaPath = `${linePath} L ${xFor(s.values.length - 1).toFixed(1)} ${yFor(yMin).toFixed(1)} L ${xFor(0).toFixed(1)} ${yFor(yMin).toFixed(1)} Z`;
            return (
              <path
                key={`${s.id}_area`}
                d={areaPath}
                fill={s.color}
                fillOpacity="0.11"
              />
            );
          })}

          {/* Lines */}
          {series.map((s) => {
            if (s.values.length < 2) return null;
            const dPath = s.values
              .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`)
              .join(' ');
            return (
              <path
                key={s.id}
                d={dPath}
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
                strokeDasharray={s.dashed ? '6 4' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Hover vertical guide & points */}
          {hoverIdx !== null && hoverIdx < count && (
            <g>
              <line
                x1={xFor(hoverIdx)}
                y1={padT}
                x2={xFor(hoverIdx)}
                y2={padT + innerH}
                stroke="#A78BFA"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              {series.map((s) => {
                const v = s.values[hoverIdx];
                if (v === undefined) return null;
                return (
                  <circle
                    key={s.id}
                    cx={xFor(hoverIdx)}
                    cy={yFor(v)}
                    r="4"
                    fill="#FFFFFF"
                    stroke={s.color}
                    strokeWidth="2.2"
                  />
                );
              })}
            </g>
          )}

          {/* Invisible hover columns */}
          {labels.map((_, i) => {
            const colW = count > 1 ? innerW / (count - 1) : innerW;
            const x = xFor(i) - colW / 2;
            return (
              <rect
                key={i}
                x={Math.max(padL, x)}
                y={padT}
                width={colW}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>

        {/* Inspection bar below chart so tooltip never clips or flickers */}
        <div className="mt-2 min-h-[24px] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#81798F] font-mono tabular-nums">
          {hoverIdx !== null && labels[hoverIdx] !== undefined ? (
            <>
              <span className="font-semibold text-[#29243A]">{labels[hoverIdx]}</span>
              {series.map((s) => (
                <span key={s.id}>
                  <span style={{ color: s.color }}>{s.label}:</span>{' '}
                  <span className="text-[#29243A]">
                    {(formatTooltip ?? formatY)(s.values[hoverIdx] ?? 0)}
                  </span>
                </span>
              ))}
            </>
          ) : (
            <span className="font-sans text-[#81798F]">Hover over chart to inspect exact period figures.</span>
          )}
        </div>
      </div>
    </div>
  );
}

export interface BarGroupItem {
  label: string;
  values: Array<{ name: string; value: number; color: string }>;
}

export function BarComparisonChart({
  items,
