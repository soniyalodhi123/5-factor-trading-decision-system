import React, { useState, useMemo } from "react";
import { generateTwoYearsData, evaluateFiveFactors, runBacktest } from "./tradingEngine";

export default function App() {
  const fullData = useMemo(() => generateTwoYearsData(), []);
  const splitIndex = Math.floor(fullData.length * 0.7);
  const inSampleData = useMemo(() => fullData.slice(0, splitIndex), [fullData, splitIndex]);
  const unseenData = useMemo(() => fullData.slice(splitIndex), [fullData, splitIndex]);

  const [weights, setWeights] = useState({ trend: 8, momentum: 7, volume: 6, volatility: 5, customGap: 7 });
  const [riskConfig, setRiskConfig] = useState({
    initialCapital: 100000, positionSizePct: 10, stopLossPct: 2.0,
    takeProfitPct: 4.0, monthlyLossLimitPct: 5.0, tradingCostPct: 0.1,
  });
  const [datasetMode, setDatasetMode] = useState("ALL");
  const [selectedDayIdx, setSelectedDayIdx] = useState(fullData.length - 2);

  const activeDataset = datasetMode === "IN_SAMPLE" ? inSampleData : datasetMode === "UNSEEN" ? unseenData : fullData;
  const backtest = useMemo(() => runBacktest(activeDataset, { ...riskConfig, weights }), [activeDataset, riskConfig, weights]);
  const unseenReport = useMemo(() => runBacktest(unseenData, { ...riskConfig, weights }), [unseenData, riskConfig, weights]);
  const dayEval = useMemo(() => evaluateFiveFactors(fullData, selectedDayIdx, weights), [fullData, selectedDayIdx, weights]);
  const day = fullData[selectedDayIdx];

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#f8fafc", color: "#0f172a", minHeight: "100vh", padding: "20px" }}>
      <div style={{ background: "#fff", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0", marginBottom: "16px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#2563eb" }}>DUMROO HACKATHON 2026 • QUANT ENGINE</div>
          <h1 style={{ margin: "2px 0", fontSize: "22px" }}>5-Factor Trading Decision System</h1>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>NIFTY-50 Proxy • 2 Years (504 Days) • 0.1% Trading Cost & Risk Controls</p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {[["ALL", "Full 2 Yrs (504d)"], ["IN_SAMPLE", "In-Sample 70%"], ["UNSEEN", "Unseen Test 30%"]].map(([id, label]) => (
            <button key={id} onClick={() => setDatasetMode(id)} style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: datasetMode === id ? "#0f172a" : "#fff", color: datasetMode === id ? "#fff" : "#0f172a", fontWeight: 600, cursor: "pointer" }}>{label}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px", marginBottom: "16px" }}>
        <div style={card}>
          <div style={lbl}>Net Profit ({datasetMode})</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: backtest.totalProfit >= 0 ? "#16a34a" : "#dc2626" }}>
            {backtest.totalProfit >= 0 ? "+" : ""}₹{backtest.totalProfit.toLocaleString("en-IN")} ({backtest.totalReturnPct}%)
          </div>
          <div style={sub}>Final Capital: ₹{backtest.finalCapital.toLocaleString("en-IN")}</div>
        </div>
        <div style={card}>
          <div style={lbl}>Win Rate & Trades</div>
          <div style={{ fontSize: "20px", fontWeight: 800 }}>{backtest.winRate}% Win Rate</div>
          <div style={sub}>{backtest.wins} Wins / {backtest.losses} Losses ({backtest.totalTrades} Trades)</div>
        </div>
        <div style={card}>
          <div style={lbl}>Largest Drawdown</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#ea580c" }}>-{backtest.maxDrawdownPct}%</div>
          <div style={sub}>Monthly Loss Limit: {riskConfig.monthlyLossLimitPct}%</div>
        </div>
        <div style={card}>
          <div style={lbl}>Unseen Test Data (30%)</div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: unseenReport.totalProfit >= 0 ? "#2563eb" : "#dc2626" }}>
            {unseenReport.totalReturnPct >= 0 ? "+" : ""}{unseenReport.totalReturnPct}% Return
          </div>
          <div style={sub}>Win Rate: {unseenReport.winRate}% ({unseenReport.totalTrades} trades)</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: "16px" }}>
        <div>
          <div style={card}>
            <h3 style={{ margin: "0 0 8px 0" }}>1. Five Factor Weights (0–10)</h3>
            <p style={{ fontSize: "12px", color: "#475569", marginTop: 0 }}>BUY if score ≥ +35, SELL if ≤ -35, else STAY OUT.</p>
            {[
              ["trend", "1. Trend (SMA 10 vs SMA 30)", "Medium-term directional trend"],
              ["momentum", "2. Momentum (RSI 14)", "Healthy zone 45–68; avoids overbought >72"],
              ["volume", "3. Volume Surge (>1.15x Avg)", "Confirms institutional participation"],
              ["volatility", "4. Volatility Filter (<1.8% Range)", "Skips erratic panic days"],
              ["customGap", "5. Bonus: Gap + Mid-Week Flow", "Custom edge: Tue–Thu opening gaps follow through"],
            ].map(([k, title, desc]) => (
              <div key={k} style={{ padding: "8px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>{title}</span><span>{weights[k]}/10</span>
                </div>
                <input type="range" min="0" max="10" value={weights[k]} onChange={(e) => setWeights({ ...weights, [k]: +e.target.value })} style={{ width: "100%" }} />
                <div style={{ fontSize: "11px", color: "#64748b" }}>{desc}</div>
              </div>
            ))}
          </div>

          <div style={{ ...card, marginTop: "14px" }}>
            <h3 style={{ margin: "0 0 10px 0" }}>2. Risk & Target Limits</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {[
                ["positionSizePct", "Position Size (%)"],
                ["stopLossPct", "Max Loss / Trade (%)"],
                ["takeProfitPct", "Profit Target (%)"],
                ["monthlyLossLimitPct", "Monthly Loss Limit (%)"],
              ].map(([k, label]) => (
                <div key={k}>
                  <label style={{ fontSize: "11px", fontWeight: 600, display: "block" }}>{label}</label>
                  <input type="number" step="0.5" value={riskConfig[k]} onChange={(e) => setRiskConfig({ ...riskConfig, [k]: +e.target.value })} style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>3. Live Decision Inspector</h3>
              <div>
                <input type="range" min="30" max={fullData.length - 2} value={selectedDayIdx} onChange={(e) => setSelectedDayIdx(+e.target.value)} />
                <span style={{ marginLeft: "8px", fontWeight: 700, fontSize: "12px" }}>{day.date}</span>
              </div>
            </div>
            <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", marginTop: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Open: ₹{day.open} | Close: ₹{day.close} | Vol: {day.volume.toLocaleString()}</div>
                <div style={{ fontSize: "13px", fontWeight: 600, marginTop: "4px" }}>Reason: {dayEval.reasonText}</div>
              </div>
              <div style={{ padding: "8px 12px", borderRadius: "8px", fontWeight: 800, background: dayEval.decision === "BUY" ? "#dcfce7" : dayEval.decision === "SELL" ? "#fee2e2" : "#e2e8f0", color: dayEval.decision === "BUY" ? "#15803d" : dayEval.decision === "SELL" ? "#b91c1c" : "#334155" }}>
                {dayEval.decision} ({dayEval.score})
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: "8px", marginTop: "10px" }}>
              {dayEval.factors.map((f, i) => (
                <div key={i} style={{ padding: "8px", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 600 }}>{f.name}</div>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: f.score > 0 ? "#16a34a" : f.score < 0 ? "#dc2626" : "#64748b" }}>
                    {f.score > 0 ? "+1 Bullish" : f.score < 0 ? "-1 Bearish" : "0 Neutral"}
                  </div>
                  <div style={{ fontSize: "11px", color: "#475569" }}>{f.detail}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...card, marginTop: "14px" }}>
            <h3 style={{ margin: "0 0 10px 0" }}>4. Profit by Period (Monthly Report)</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: "8px" }}>
              {backtest.monthlyReport.slice(-12).map((m) => (
                <div key={m.month} style={{ padding: "8px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", textAlign: "center" }}>
                  <div style={{ fontSize: "11px", fontWeight: 600, color: "#64748b" }}>{m.month}</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: m.pnl >= 0 ? "#16a34a" : "#dc2626" }}>{m.pnl >= 0 ? "+" : ""}₹{m.pnl.toFixed(0)}</div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>{m.wins}/{m.trades} wins</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...card, marginTop: "14px" }}>
            <h3 style={{ margin: "0 0 10px 0" }}>5. Executed Trade Log (With Reasons)</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                    <th style={{ padding: "8px" }}>Date</th>
                    <th style={{ padding: "8px" }}>Signal</th>
                    <th style={{ padding: "8px" }}>Entry → Exit</th>
                    <th style={{ padding: "8px" }}>Net P&L</th>
                    <th style={{ padding: "8px" }}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {backtest.recentTrades.map((t) => (
                    <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px" }}>{t.date}</td>
                      <td style={{ padding: "8px" }}>
                        <span style={{ padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, background: t.decision === "BUY" ? "#dcfce7" : "#fee2e2", color: t.decision === "BUY" ? "#15803d" : "#b91c1c" }}>{t.decision}</span>
                      </td>
                      <td style={{ padding: "8px" }}>{t.entryPrice} → {t.exitPrice}</td>
                      <td style={{ padding: "8px", fontWeight: 700, color: t.pnl >= 0 ? "#16a34a" : "#dc2626" }}>{t.pnl >= 0 ? "+" : ""}₹{t.pnl}</td>
                      <td style={{ padding: "8px", fontSize: "11px" }}>{t.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const card = { background: "#fff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" };
const lbl = { fontSize: "12px", color: "#64748b", fontWeight: 600 };
const sub = { fontSize: "12px", color: "#475569", marginTop: "4px" };