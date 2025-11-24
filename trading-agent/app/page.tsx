"use client";

import { useMemo, useState } from "react";
import {
  AgentConfig,
  analyzeMarket,
  formatCurrency,
  formatPercentage,
  parseCsv,
  StrategyKey,
} from "./lib/analytics";
import { SAMPLE_DATA } from "./lib/sampleData";

const DEFAULT_CONFIG: AgentConfig = {
  accountBalance: 25000,
  riskPerTrade: 0.01,
  stopLossMultiplier: 1.4,
  takeProfitMultiple: 2.2,
  bias: "auto",
  strategy: "trend",
  maxConcurrentPositions: 4,
};

const STRATEGY_LABEL: Record<StrategyKey, string> = {
  trend: "Trend Following",
  mean: "Mean Reversion",
  breakout: "Breakout Momentum",
};

const ACTION_LABEL: Record<string, string> = {
  buy: "Go Long",
  sell: "Go Short",
  hold: "No Trade",
};

const CONFIDENCE_BADGE = (value: number) => {
  if (value >= 0.66) return "High conviction alignment";
  if (value >= 0.4) return "Balanced conviction";
  return "Exploratory setup";
};

export default function Home() {
  const [config, setConfig] = useState<AgentConfig>(DEFAULT_CONFIG);
  const [currency, setCurrency] = useState("USD");
  const [rawInput, setRawInput] = useState("");
  const [prices, setPrices] = useState(SAMPLE_DATA);
  const [importError, setImportError] = useState<string | null>(null);

  const decision = useMemo(() => {
    try {
      return analyzeMarket(prices, config);
    } catch {
      return null;
    }
  }, [prices, config]);

  const handleConfigChange = <K extends keyof AgentConfig>(
    key: K,
    value: AgentConfig[K]
  ) => {
    setConfig((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleImport = () => {
    if (!rawInput.trim()) {
      setImportError("Paste CSV data with timestamp, open, high, low, close.");
      return;
    }
    const parsed = parseCsv(rawInput);
    if (parsed.length < 10) {
      setImportError("Need at least 10 rows of OHLC data to evaluate.");
      return;
    }
    setPrices(parsed);
    setImportError(null);
  };

  const resetSample = () => {
    setPrices(SAMPLE_DATA);
    setRawInput("");
    setImportError(null);
  };

  const allocationSuggestion = useMemo(() => {
    if (!decision) return null;
    const exposure = Math.min(
      decision.plan.positionSize * decision.plan.entryPrice,
      config.accountBalance * 0.6
    );
    const capitalLeft = config.accountBalance - exposure;
    return {
      exposure,
      capitalLeft,
      utilization: exposure / config.accountBalance,
    };
  }, [decision, config.accountBalance]);

  const guardRails = useMemo(() => {
    if (!decision) return [];
    const rails: string[] = [];
    if (config.riskPerTrade > 0.02) {
      rails.push("Risk per trade exceeds 2%; scale back for capital protection.");
    }
    if (config.stopLossMultiplier < 1) {
      rails.push("Stop loss multiplier too tight; consider ≥ 1.0 to avoid noise exits.");
    }
    if (decision.plan.action === "buy" && decision.diagnostics.rsi > 70) {
      rails.push("Momentum stretched. Deploy staggered entries to reduce slippage.");
    }
    if (decision.plan.action === "sell" && decision.diagnostics.rsi < 30) {
      rails.push("Momentum oversold. Trailing stops recommended.");
    }
    return rails;
  }, [config.riskPerTrade, config.stopLossMultiplier, decision]);

  return (
    <div className="min-h-screen bg-slate-950 pb-32 text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 pt-12 sm:px-8 lg:px-12">
        <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-8 shadow-xl shadow-slate-950/40 backdrop-blur-lg">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-wide text-emerald-300">
                Autonomous Trade Agent
              </span>
              <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Deploy disciplined, risk-aware execution across every trade.
              </h1>
              <p className="text-lg text-slate-300">
                Configure risk, precision stops, and conviction thresholds. Feed the
                agent raw market structure to generate decisive entries, managed
                exits, and capital allocations engineered to compound profit.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {decision && (
                <>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Primary Action
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {ACTION_LABEL[decision.plan.action]}
                    </p>
                    <p className="mt-3 text-sm text-emerald-300">
                      {CONFIDENCE_BADGE(decision.plan.confidence)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Risk Packet
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {formatCurrency(decision.plan.riskCapital, currency)}
                    </p>
                    <p className="mt-3 text-sm text-slate-400">
                      {formatPercentage(config.riskPerTrade)} per deployment
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-[420px_1fr]">
          <div className="space-y-8">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Risk Controls</h2>
                <select
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm text-slate-200 focus:border-emerald-400 focus:outline-none"
                >
                  {["USD", "EUR", "GBP", "JPY", "INR"].map((option) => (
                    <option key={option} value={option} className="bg-slate-900">
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-6 space-y-5">
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">Account balance</span>
                  <input
                    type="number"
                    value={config.accountBalance}
                    onChange={(event) =>
                      handleConfigChange("accountBalance", Number(event.target.value))
                    }
                    min={1000}
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">
                    Risk per trade (% of balance)
                  </span>
                  <input
                    type="number"
                    value={config.riskPerTrade * 100}
                    onChange={(event) =>
                      handleConfigChange(
                        "riskPerTrade",
                        Number(event.target.value) / 100
                      )
                    }
                    min={0.1}
                    step={0.1}
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">
                    Stop loss multiplier (ATR units)
                  </span>
                  <input
                    type="number"
                    value={config.stopLossMultiplier}
                    onChange={(event) =>
                      handleConfigChange("stopLossMultiplier", Number(event.target.value))
                    }
                    min={0.5}
                    step={0.1}
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">
                    Reward multiple (vs. risk)
                  </span>
                  <input
                    type="number"
                    value={config.takeProfitMultiple}
                    onChange={(event) =>
                      handleConfigChange(
                        "takeProfitMultiple",
                        Number(event.target.value)
                      )
                    }
                    min={1.2}
                    step={0.1}
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">Bias</span>
                  <select
                    value={config.bias}
                    onChange={(event) =>
                      handleConfigChange("bias", event.target.value as AgentConfig["bias"])
                    }
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="auto">Auto mirror trend</option>
                    <option value="long">Long exposure only</option>
                    <option value="short">Short exposure only</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">Strategy engine</span>
                  <select
                    value={config.strategy}
                    onChange={(event) =>
                      handleConfigChange(
                        "strategy",
                        event.target.value as AgentConfig["strategy"]
                      )
                    }
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="trend">Trend Following</option>
                    <option value="mean">Mean Reversion</option>
                    <option value="breakout">Breakout Momentum</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">Max concurrent positions</span>
                  <input
                    type="number"
                    value={config.maxConcurrentPositions}
                    onChange={(event) =>
                      handleConfigChange(
                        "maxConcurrentPositions",
                        Number(event.target.value)
                      )
                    }
                    min={1}
                    max={12}
                    className="rounded-2xl border border-slate-800 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-400 focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
              <h2 className="text-lg font-semibold text-white">
                Market Data Ingestion
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Paste OHLC candles (timestamp, open, high, low, close[, volume]) to
                override the live playbook. Sample data keeps the agent active.
              </p>
              <textarea
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value)}
                rows={8}
                placeholder="timestamp,open,high,low,close,volume"
                className="mt-4 w-full rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
              {importError && (
                <p className="mt-2 text-sm text-rose-400">{importError}</p>
              )}
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleImport}
                  className="flex-1 rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                >
                  Ingest Data
                </button>
                <button
                  type="button"
                  onClick={resetSample}
                  className="flex-1 rounded-2xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-600"
                >
                  Use Sample Set
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {decision && (
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8 shadow-lg">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-sm uppercase tracking-wide text-slate-400">
                      Strategy Alignment
                    </p>
                    <h2 className="mt-2 text-3xl font-semibold text-white">
                      {STRATEGY_LABEL[config.strategy]}
                    </h2>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-emerald-300">
                      Trend {decision.diagnostics.trendScore >= 0 ? "Bullish" : "Bearish"} ·{" "}
                      {formatPercentage(Math.abs(decision.diagnostics.trendScore))}
                    </span>
                    <span className="rounded-full border border-slate-700 px-4 py-2 text-slate-300">
                      RSI {decision.diagnostics.rsi.toFixed(1)}
                    </span>
                  </div>
                </div>

                <div className="mt-8 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-6">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Position Sizing
                    </p>
                    <div className="mt-4 space-y-3 text-sm text-slate-300">
                      <div className="flex items-center justify-between">
                        <span>Entry</span>
                        <span className="font-medium text-white">
                          {formatCurrency(decision.plan.entryPrice, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Stop Loss</span>
                        <span className="font-medium text-rose-300">
                          {formatCurrency(decision.plan.stopLoss, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Take Profit</span>
                        <span className="font-medium text-emerald-300">
                          {formatCurrency(decision.plan.takeProfit, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Risk / Unit</span>
                        <span>{formatCurrency(decision.plan.riskPerUnit, currency)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Position Size</span>
                        <span className="font-semibold text-white">
                          {decision.plan.positionSize.toLocaleString()} units
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-6">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Trade Management
                    </p>
                    <div className="mt-4 space-y-3 text-sm text-slate-300">
                      <div className="flex items-center justify-between">
                        <span>Capital deployed</span>
                        <span>{formatCurrency(decision.plan.riskCapital, currency)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Target reward</span>
                        <span>
                          {formatCurrency(decision.plan.expectedReward, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Confidence</span>
                        <span>{formatPercentage(decision.plan.confidence)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Volatility</span>
                        <span>
                          {formatPercentage(decision.diagnostics.volatility)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Guard rails</span>
                        <span>{guardRails.length || "Clear"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 grid gap-4 text-sm text-slate-300 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Allocation Blueprint
                    </p>
                    {allocationSuggestion && (
                      <ul className="mt-4 space-y-2">
                        <li className="flex items-center justify-between">
                          <span>Core exposure</span>
                          <span className="font-medium text-white">
                            {formatCurrency(allocationSuggestion.exposure, currency)}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Capital standby</span>
                          <span>
                            {formatCurrency(allocationSuggestion.capitalLeft, currency)}
                          </span>
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Utilization</span>
                          <span>
                            {formatPercentage(allocationSuggestion.utilization)}
                          </span>
                        </li>
                      </ul>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Execution Notes
                    </p>
                    <ul className="mt-4 space-y-2">
                      {decision.plan.notes.map((note, index) => (
                        <li key={`${note}-${index}`} className="flex gap-3 text-slate-200">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Market Structure Snapshot
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Agent extracts trend, volatility, and momentum across your data feed.
                  </p>
                </div>
                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs uppercase tracking-wide text-slate-300">
                  Using {prices.length} candles
                </span>
              </div>
              <div className="mt-6 grid gap-3 text-sm text-slate-200 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    Latest Close
                  </p>
                  <p className="mt-2 text-xl font-semibold text-white">
                    {formatCurrency(prices[prices.length - 1]?.close ?? 0, currency)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {prices[prices.length - 1]?.timestamp}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    12 vs 26 SMA
                  </p>
                  <p className="mt-2 text-xl font-semibold text-emerald-300">
                    {decision?.diagnostics.trendScore
                      ? `${(decision.diagnostics.trendScore * 100).toFixed(2)}`
                      : "0.00"}
                    <span className="ml-1 text-base text-slate-400">trend score</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Positive favours long bias, negative supports shorts.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    ATR Volatility
                  </p>
                  <p className="mt-2 text-xl font-semibold text-white">
                    {decision
                      ? `${(decision.diagnostics.volatility * 100).toFixed(2)}%`
                      : "0.00%"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Drives stop placement and reward bands.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    Support Level
                  </p>
                  <p className="mt-2 text-xl font-semibold text-white">
                    {decision?.diagnostics.support
                      ? formatCurrency(decision.diagnostics.support, currency)
                      : "—"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    Resistance Level
                  </p>
                  <p className="mt-2 text-xl font-semibold text-white">
                    {decision?.diagnostics.resistance
                      ? formatCurrency(decision.diagnostics.resistance, currency)
                      : "—"}
                  </p>
                </div>
              </div>

              {!!guardRails.length && (
                <div className="mt-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-200">
                  <p className="text-xs uppercase tracking-wide">Risk Flags</p>
                  <ul className="mt-2 space-y-2">
                    {guardRails.map((item, index) => (
                      <li key={`${item}-${index}`} className="flex gap-3">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-300" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
