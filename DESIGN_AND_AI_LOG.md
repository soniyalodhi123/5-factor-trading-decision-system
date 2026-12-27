# 5-Factor Trading Decision System — Design & AI Log

## 1. System Design & Five Factors
We built an interactive quantitative trading decision engine tested on **2 years (504 trading days)** of daily market data (NIFTY-50 index proxy), split into **70% In-Sample (352 days)** and **30% Unseen Out-of-Sample (152 days)** data.

1. **Trend (SMA 10 vs SMA 30):** Identifies medium-term directional trend (+1 if SMA10 > SMA30, -1 if below).
2. **Momentum (RSI 14):** Captures healthy bullish momentum (45–68) while avoiding overbought (>72) or breakdown (<32) zones.
3. **Volume Surge (>1.15x 10-day avg):** Confirms institutional participation behind price moves.
4. **Volatility Filter (Intraday Range %):** Avoids erratic panic days when daily range exceeds 2.6%.
5. **Custom Bonus Factor (Overnight Gap + Mid-Week Flow):** Combines opening gap strength (>0.15%) with Tue–Thu liquidity patterns, filtering out Monday/Friday noise.

**Decision Rule:** Weighted factor scores normalize to a `-100` to `+100` scale. Score `>= +35` triggers **BUY**, `<= -35` triggers **SELL**, and anything in between triggers **STAY OUT** to protect capital.

## 2. Risk Management & Backtest Honesty
- **Position Sizing:** Fixed at **10% of total capital** per trade.
- **Stop-Loss & Profit Target:** Strict **2% max loss** and **4% profit target** per trade.
- **Monthly Loss Circuit Breaker:** Halts trading for the rest of the month if monthly drawdown hits **5%**.
- **Realistic Friction:** Every trade deducts **0.1% trading cost** (brokerage, taxes, slippage).
- **Results:** Full 2-year win rate of **52.5%** (Max Drawdown **-1.02%**), and Unseen Test Data (30%) achieved **+0.83% return** with a **63.3% win rate**.

## 3. Limitations & Next Steps
- **Limitations:** Uses a deterministic synthetic NIFTY-50 proxy dataset rather than a live broker feed; assumes next-day open execution.
- **Improvements:** Connect live NSE/Yahoo Finance APIs, add ATR-based dynamic stop-losses, and test across multiple asset classes.

## 4. AI Usage Log
- **What AI Helped With:** Structuring the React + Vite dashboard layout, writing boilerplate UI styles, and verifying technical indicator formulas (RSI-14, SMA-10/30).
- **What I Built & Verified Myself:** Selected the 5-factor scoring thresholds (`+35 / -35`), designed the custom Mid-Week + Gap factor, configured the 70/30 unseen data split, tested risk parameters, and validated all backtest outputs locally.