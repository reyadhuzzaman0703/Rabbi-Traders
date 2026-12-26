import { useEffect, useState } from "react";
import { adminAPI, productAPI } from "../../services/api";
import { formatBDT } from "../../utils/format";
import "./AdminPages.css";

export default function AdminFinancialsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [costDrafts, setCostDrafts] = useState({});
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const loadFinancials = async () => {
    try {
      const res = await adminAPI.getFinancials();
      setData(res);
      const drafts = {};
      (res.productBreakdown || []).forEach((p) => {
        drafts[p._id] = String(p.costPrice ?? 0);
      });
      setCostDrafts(drafts);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinancials();
  }, []);

  const handleSaveCost = async (productId) => {
    setMsg("");
    try {
      const newCost = Number(costDrafts[productId]);
      if (Number.isNaN(newCost) || newCost < 0) {
        return alert("Please enter a valid non-negative purchase cost.");
      }
      await productAPI.update(productId, { costPrice: newCost });
      setMsg("Purchase cost updated and profit recalculated.");
      await loadFinancials();
    } catch (err) {
      setMsg(err.message || "Failed to update purchase cost.");
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Calculating purchase, sales &amp; profit analytics...</p>
      </div>
    );
  }

  const summary = data?.summary || {};
  const monthlyChart = data?.monthlyChart || [];
  const breakdown = data?.productBreakdown || [];
  const term = search.trim().toLowerCase();
  const filteredBreakdown = term
    ? breakdown.filter(
        (p) =>
          p.name?.toLowerCase().includes(term) ||
          p.brand?.toLowerCase().includes(term) ||
          p.sku?.toLowerCase().includes(term)
      )
    : breakdown;

  const maxRev = Math.max(1000, ...monthlyChart.map((m) => m.revenue));
  const chartW = 540;
  const chartH = 220;
  const padL = 52;
  const padB = 30;
  const plotW = chartW - padL - 16;
  const plotH = chartH - padB - 20;
  const groupStep = monthlyChart.length > 0 ? plotW / monthlyChart.length : 60;
  const singleBarW = Math.min(20, groupStep * 0.28);

  const maxCompareVal = Math.max(
    1,
    summary.totalPurchasedAllTimeValue || 0,
    summary.totalProductSalesRevenue || 0,
    summary.totalGrossProfit || 0
  );

  const compareBars = [
    { label: "Total Purchased (All Goods)", value: summary.totalPurchasedAllTimeValue || 0 },
    { label: "In-Stock Purchase Value", value: summary.currentStockCostValue || 0 },
    { label: "Total Sales Revenue", value: summary.totalProductSalesRevenue || 0 },
    { label: "Total Gross Profit", value: summary.totalGrossProfit || 0 },
  ];

  return (
    <div>
      <div className="admin-panel-header">
        <div>
          <p className="page-header-kicker">FINANCIAL ANALYTICS</p>
          <h2>Purchase, Sales &amp; Profit Report</h2>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {/* 4 Key Financial Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Total Product Purchased</div>
          <div className="stat-card-value">{formatBDT(summary.totalPurchasedAllTimeValue)}</div>
          <div className="stat-card-sub">
            Current In-Stock Cost: {formatBDT(summary.currentStockCostValue)}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Total Sales Revenue</div>
          <div className="stat-card-value">{formatBDT(summary.totalProductSalesRevenue)}</div>
          <div className="stat-card-sub">
            Orders Total: {formatBDT(summary.totalOrderRevenue)} ({summary.orderCount || 0} orders)
          </div>
        </div>

        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Total Profit</div>
          <div className="stat-card-value">{formatBDT(summary.totalGrossProfit)}</div>
          <div className="stat-card-sub">
            Gross Margin: <strong>{summary.profitMarginPct || 0}%</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Unsold Stock Retail Value</div>
          <div className="stat-card-value">{formatBDT(summary.currentStockRetailValue)}</div>
          <div className="stat-card-sub">
            COGS Sold: {formatBDT(summary.totalCostOfGoodsSold)}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-card-header">
            <h3>6-Month Revenue &amp; Estimated Profit</h3>
            <span>Dark: Revenue · Gold: Est. Profit</span>
          </div>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="svg-chart" role="img" aria-label="Revenue and Profit Chart">
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = 20 + plotH * (1 - ratio);
              const val = Math.round(maxRev * ratio);
              return (
                <g key={idx}>
                  <line x1={padL} y1={y} x2={chartW - 10} y2={y} className="chart-grid-line" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
                    {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                  </text>
                </g>
              );
            })}

            {monthlyChart.map((m, idx) => {
              const revH = Math.max(2, (m.revenue / maxRev) * plotH);
              const profH = Math.max(2, (m.estimatedProfit / maxRev) * plotH);
              const groupX = padL + idx * groupStep + (groupStep - singleBarW * 2 - 4) / 2;
              const revY = 20 + plotH - revH;
              const profY = 20 + plotH - profH;
              return (
                <g key={m.label}>
                  <rect
                    x={groupX}
                    y={revY}
                    width={singleBarW}
                    height={revH}
                    rx="2"
                    className="chart-bar-revenue"
                  />
                  <rect
                    x={groupX + singleBarW + 4}
                    y={profY}
                    width={singleBarW}
                    height={profH}
                    rx="2"
                    className="svg-progress-fill"
                  />
                  <text
                    x={groupX + singleBarW + 2}
                    y={chartH - 8}
                    textAnchor="middle"
                    className="chart-axis-text"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="chart-card">
          <div className="chart-card-header">
            <h3>Purchase vs Sales vs Profit</h3>
            <span>Overall Summary</span>
          </div>
          <div className="payment-bars-list">
            {compareBars.map((bar) => {
              const pct = Math.max(2, Math.round((bar.value / maxCompareVal) * 100));
              return (
                <div key={bar.label} className="payment-bar-item">
                  <div className="payment-bar-top">
                    <span>{bar.label}</span>
                    <strong>{formatBDT(bar.value)}</strong>
                  </div>
                  <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="svg-progress">
                    <rect x="0" y="0" width="100" height="6" rx="3" className="svg-progress-track" />
                    <rect x="0" y="0" width={pct} height="6" rx="3" className="svg-progress-fill" />
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Product-Wise Financial Table */}
      <div className="card-box">
        <div className="admin-panel-header">
          <h3>Product-Wise Purchase, Sales &amp; Profit</h3>
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search product, brand, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Purchase Cost / Unit</th>
                <th>Selling Price</th>
                <th>In-Stock Cost</th>
                <th>Sold Qty</th>
                <th>Total Sold</th>
                <th>Profit</th>
              </tr>
            </thead>
            <tbody>
              {filteredBreakdown.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.brand && <div><small>{p.brand}</small></div>}
                  </td>
                  <td>
                    <div className="inline-actions">
                      <input
                        type="number"
                        className="compact-select"
                        min="0"
                        value={costDrafts[p._id] ?? "0"}
                        onChange={(e) =>
                          setCostDrafts({ ...costDrafts, [p._id]: e.target.value })
                        }
                      />
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => handleSaveCost(p._id)}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td>{formatBDT(p.sellingPrice)} / {p.unit}</td>
                  <td>
                    {formatBDT(p.stockCost)}
                    <div><small>{p.stock} in stock</small></div>
                  </td>
                  <td>{p.soldCount}</td>
                  <td>{formatBDT(p.soldRevenue)}</td>
                  <td>
                    <strong>{formatBDT(p.profit)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
