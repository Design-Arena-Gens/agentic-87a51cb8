## Apex Trade Agent

Agent-driven trading cockpit that orchestrates risk, execution and capital allocation for discretionary and systematic traders.

### Features

- **Risk engine** – configure account size, risk-per-trade, ATR-based stop tuning and capital exposure limits.
- **Strategy modes** – switch between trend following, breakout momentum and mean reversion overlays with automatic bias control.
- **Data ingestion** – paste OHLC candles (timestamp, open, high, low, close[, volume]) to feed the agent your market.
- **Decision intelligence** – instant sizing, stop, target, reward and conviction metrics with execution notes and guard rails.
- **Capital blueprint** – recommended exposure utilisation plus reserve capital guidance to keep drawdowns controlled.

### Quickstart

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` to interact with the agent UI. Update `app/page.tsx` or extend the helper analytics in `app/lib/analytics.ts` to customise strategies or broker integrations.

### Production Build

```bash
npm run build
npm run start
```

### Deployment

Ready for Vercel deployment. Set `VERCEL_TOKEN` in your environment and run:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-87a51cb8
```
