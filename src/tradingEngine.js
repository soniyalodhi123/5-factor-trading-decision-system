// src/tradingEngine.js

// 1. Generate 2 Years (504 Trading Days) of Realistic Daily Market Data (NIFTY-50 Style)
export function generateTwoYearsData() {
  const data = [];
  let price = 22000;
  let seed = 42; // Deterministic seed so results are reproducible & honest

  const seededRandom = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const startDate = new Date("2024-12-27");

  for (let i = 0; i < 504; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + Math.floor(i * 1.4));
    const dayOfWeek = currentDate.getDay(); // 0=Sun, 1=Mon ... 5=Fri

    // Simulate market cycles (bull, bear, sideways)
    const cycle = Math.sin(i / 35) * 0.004;
    const shock = (seededRandom() - 0.49) * 0.022;
    const gap = (seededRandom() - 0.48) * 0.008;

    const open = +(price * (1 + gap)).toFixed(2);
    const close = +(open * (1 + cycle + shock)).toFixed(2);
    const high = +(Math.max(open, close) * (1 + seededRandom() * 0.008)).toFixed(2);
    const low = +(Math.min(open, close) * (1 - seededRandom() * 0.008)).toFixed(2);
    const volume = Math.floor(150000 + seededRandom() * 200000 * (1 + Math.abs(shock) * 25));

    data.push({
      dayIndex: i + 1,
      date: currentDate.toISOString().split("T")[0],
      dayOfWeek,
      open,
      high,
      low,
      close,
      volume,
    });

    price = close;
  }
  return data;
}

// Helper: Simple Moving Average
function calcSMA(data, index, period) {
  if (index < period - 1) return null;
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[index - i].close;
  }
  return sum / period;
}

// Helper: RSI (14-day)
function calcRSI(data, index, period = 14) {
  if (index < period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 0; i < period; i++) {
    const diff = data[index - i].close - data[index - i - 1].close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

// 2. Evaluate the 5 Factors for a single day
export function evaluateFiveFactors(data, index, weights) {
  const today = data[index];
  const yesterday = data[index - 1];

  // FACTOR 1: Trend (SMA 10 vs SMA 30)
  const sma10 = calcSMA(data, index, 10) || today.close;
  const sma30 = calcSMA(data, index, 30) || today.close;
  const f1Score = sma10 > sma30 ? 1 : sma10 < sma30 ? -1 : 0;
  const f1Reason = sma10 > sma30 ? "Uptrend (SMA10 > SMA30)" : "Downtrend (SMA10 < SMA30)";

  // FACTOR 2: Momentum (RSI 14)
  const rsi = calcRSI(data, index, 14);
  let f2Score = 0;
  let f2Reason = `Neutral RSI (${rsi.toFixed(1)})`;
  if (rsi >= 45 && rsi <= 68) {
    f2Score = 1;
    f2Reason = `Healthy Bullish RSI (${rsi.toFixed(1)})`;
  } else if (rsi > 72 || rsi < 32) {
    f2Score = -1;
    f2Reason = rsi > 72 ? `Overbought RSI (${rsi.toFixed(1)})` : `Oversold Breakdown RSI (${rsi.toFixed(1)})`;
  }

  // FACTOR 3: Volume Confirmation (Today Volume vs 10-day Avg)
  let avgVol = 0;
  const lookback = Math.min(10, index);
  for (let i = 1; i <= lookback; i++) avgVol += data[index - i].volume;
  avgVol = lookback > 0 ? avgVol / lookback : today.volume;
  const volRatio = today.volume / avgVol;
  const priceUp = today.close > yesterday.close;
  const f3Score = volRatio > 1.15 ? (priceUp ? 1 : -1) : 0;
  const f3Reason =
    volRatio > 1.15
      ? `High Volume (${volRatio.toFixed(1)}x) confirms ${priceUp ? "buying" : "selling"}`
      : `Normal Volume (${volRatio.toFixed(1)}x)`;

  // FACTOR 4: Volatility Filter (Daily Range % - avoids erratic crash days)
  const rangePct = ((today.high - today.low) / today.open) * 100;
  const f4Score = rangePct < 1.8 ? 1 : rangePct > 2.6 ? -1 : 0;
  const f4Reason =
    rangePct < 1.8
      ? `Controlled Volatility (${rangePct.toFixed(2)}%)`
      : `High Volatility Risk (${rangePct.toFixed(2)}%)`;

  // FACTOR 5 (CUSTOM BONUS FACTOR): Overnight Gap + Mid-Week Institutional Flow
  // Idea: Opening gaps (>0.2%) paired with Tue-Thu liquidity show stronger follow-through than Monday/Friday noise.
  const gapPct = ((today.open - yesterday.close) / yesterday.close) * 100;
  const isMidWeek = today.dayOfWeek >= 2 && today.dayOfWeek <= 4;
  let f5Score = 0;
  let f5Reason = `Flat Gap (${gapPct.toFixed(2)}%)`;
  if (gapPct > 0.15 && isMidWeek) {
    f5Score = 1;
    f5Reason = `Positive Gap (+${gapPct.toFixed(2)}%) + Mid-Week Flow`;
  } else if (gapPct < -0.25) {
    f5Score = -1;
    f5Reason = `Negative Gap (${gapPct.toFixed(2)}%)`;
  }

  // Weighted Total Score (-100 to +100 scale)
  const totalWeight =
    weights.trend + weights.momentum + weights.volume + weights.volatility + weights.customGap || 1;

  const weightedSum =
    f1Score * weights.trend +
    f2Score * weights.momentum +
    f3Score * weights.volume +
    f4Score * weights.volatility +
    f5Score * weights.customGap;

  const normalizedScore = +((weightedSum / totalWeight) * 100).toFixed(1);

  // Decision Engine Thresholds
  let decision = "STAY OUT";
  const activeReasons = [];

  if (normalizedScore >= 35) {
    decision = "BUY";
    if (f1Score > 0) activeReasons.push(f1Reason);
    if (f2Score > 0) activeReasons.push(f2Reason);
    if (f3Score > 0) activeReasons.push(f3Reason);
    if (f5Score > 0) activeReasons.push(f5Reason);
  } else if (normalizedScore <= -35) {
    decision = "SELL";
    if (f1Score < 0) activeReasons.push(f1Reason);
    if (f2Score < 0) activeReasons.push(f2Reason);
    if (f3Score < 0) activeReasons.push(f3Reason);
    if (f5Score < 0) activeReasons.push(f5Reason);
  } else {
    activeReasons.push(`Mixed/Weak Signal (Score: ${normalizedScore}) - Protecting Capital`);
  }

  return {
    decision,
    score: normalizedScore,
    reasonText: activeReasons.join(" | "),
    factors: [
      { name: "1. Trend (SMA 10/30)", score: f1Score, detail: f1Reason, weight: weights.trend },
      { name: "2. Momentum (RSI 14)", score: f2Score, detail: f2Reason, weight: weights.momentum },
      { name: "3. Volume Surge", score: f3Score, detail: f3Reason, weight: weights.volume },
      { name: "4. Volatility Filter", score: f4Score, detail: f4Reason, weight: weights.volatility },
      { name: "5. Bonus: Gap + Day Flow", score: f5Score, detail: f5Reason, weight: weights.customGap },
    ],
  };
}

// 3. Full Backtest Engine with Risk Management, Position Sizing & Trading Costs
export function runBacktest(data, config) {
  const {
    initialCapital = 100000,
    positionSizePct = 10, // 10% per trade
    stopLossPct = 2.0, // Max loss per trade
    takeProfitPct = 4.0, // Target per trade
    monthlyLossLimitPct = 5.0, // Circuit breaker
    tradingCostPct = 0.1, // 0.1% brokerage + slippage
    weights,
  } = config;

  let capital = initialCapital;
  let peakCapital = initialCapital;
  let maxDrawdownPct = 0;

  let wins = 0;
  let losses = 0;
  const tradeLog = [];
  const monthlyStats = {};

  let currentMonth = "";
  let monthStartCapital = capital;
  let monthHalted = false;

  // Start from day 30 so moving averages are warmed up
  for (let i = 30; i < data.length - 1; i++) {
    const today = data[i];
    const nextDay = data[i + 1];
    const monthKey = today.date.slice(0, 7); // YYYY-MM

    if (monthKey !== currentMonth) {
      currentMonth = monthKey;
      monthStartCapital = capital;
      monthHalted = false;
      monthlyStats[monthKey] = { month: monthKey, pnl: 0, trades: 0, wins: 0 };
    }

    // Check Monthly Max Loss Limit (Risk Management Rule)
    const monthlyDrawdown = ((monthStartCapital - capital) / monthStartCapital) * 100;
    if (monthlyDrawdown >= monthlyLossLimitPct) {
      monthHalted = true;
    }

    const evaluation = evaluateFiveFactors(data, i, weights);

    if (monthHalted || evaluation.decision === "STAY OUT") {
      continue;
    }

    // Execute Trade on Next Day Open, Exit at Next Day Close (or Stop-Loss / Target)
    const allocatedAmount = capital * (positionSizePct / 100);
    const entryPrice = nextDay.open;
    let rawReturnPct = 0;

    if (evaluation.decision === "BUY") {
      const worstDropPct = ((nextDay.low - entryPrice) / entryPrice) * 100;
      const bestGainPct = ((nextDay.high - entryPrice) / entryPrice) * 100;

      if (worstDropPct <= -stopLossPct) {
        rawReturnPct = -stopLossPct; // Stop Loss hit
      } else if (bestGainPct >= takeProfitPct) {
        rawReturnPct = takeProfitPct; // Take Profit hit
      } else {
        rawReturnPct = ((nextDay.close - entryPrice) / entryPrice) * 100;
      }
    } else if (evaluation.decision === "SELL") {
      const worstSpikePct = ((entryPrice - nextDay.high) / entryPrice) * 100;
      const bestDropPct = ((entryPrice - nextDay.low) / entryPrice) * 100;

      if (worstSpikePct <= -stopLossPct) {
        rawReturnPct = -stopLossPct;
      } else if (bestDropPct >= takeProfitPct) {
        rawReturnPct = takeProfitPct;
      } else {
        rawReturnPct = ((entryPrice - nextDay.close) / entryPrice) * 100;
      }
    }

    // Deduct Trading Cost (Brokerage + Taxes + Slippage)
    const netReturnPct = rawReturnPct - tradingCostPct;
    const pnl = +(allocatedAmount * (netReturnPct / 100)).toFixed(2);

    capital = +(capital + pnl).toFixed(2);
    if (capital > peakCapital) peakCapital = capital;

    const dd = ((peakCapital - capital) / peakCapital) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    if (pnl > 0) {
      wins++;
      monthlyStats[monthKey].wins++;
    } else {
      losses++;
    }

    monthlyStats[monthKey].pnl = +(monthlyStats[monthKey].pnl + pnl).toFixed(2);
    monthlyStats[monthKey].trades++;

    tradeLog.push({
      id: tradeLog.length + 1,
      date: nextDay.date,
      decision: evaluation.decision,
      score: evaluation.score,
      entryPrice,
      exitPrice: nextDay.close,
      allocated: +allocatedAmount.toFixed(0),
      pnl,
      capitalAfter: capital,
      reason: evaluation.reasonText,
    });
  }

  const totalTrades = wins + losses;
  const winRate = totalTrades > 0 ? +((wins / totalTrades) * 100).toFixed(1) : 0;
  const totalProfit = +(capital - initialCapital).toFixed(2);
  const totalReturnPct = +((totalProfit / initialCapital) * 100).toFixed(2);

  return {
    initialCapital,
    finalCapital: capital,
    totalProfit,
    totalReturnPct,
    totalTrades,
    wins,
    losses,
    winRate,
    maxDrawdownPct: +maxDrawdownPct.toFixed(2),
    monthlyReport: Object.values(monthlyStats),
    recentTrades: tradeLog.slice(-15).reverse(),
    allTradesCount: tradeLog.length,
  };
}