import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge";
import { adminAPI } from "../../services/api";
import { formatBDT, formatDate, PAYMENT_METHOD_LABELS } from "../../utils/format";
import "./AdminPages.css";

const STATUS_COLORS = {
  Pending: "#d97706",
  Confirmed: "#1e4e8c",
  Processing: "#9b7a4b",
  "Ready for Delivery": "#6e5635",
  Shipped: "#2563eb",
  Delivered: "#1c6b3a",
  Cancelled: "#9b1c1c",
};

const STATUS_DOT_CLASSES = {
  Pending: "dot-amber",
  Confirmed: "dot-blue",
  Processing: "dot-bronze",
  "Ready for Delivery": "dot-bronze",
  Shipped: "dot-blue",
  Delivered: "dot-green",
  Cancelled: "dot-red",
};

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    adminAPI
      .getDashboard()
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const topProducts = data?.topProducts || [];
  const monthlyRevenue = data?.charts?.monthlyRevenue || [];
  const ordersByStatus = data?.charts?.ordersByStatus || [];
  const paymentMethods = data?.charts?.paymentMethods || [];
  const brandSales = data?.charts?.brandSales || [];
  const maxBrandSold = Math.max(1, ...brandSales.map((b) => b.totalSold));
  const term = search.trim().toLowerCase();
  const filteredRecentOrders = term
    ? recentOrders.filter(
        (o) =>
          o.orderNumber?.toLowerCase().includes(term) ||
          o.customer?.name?.toLowerCase().includes(term) ||
          o.deliveryAddress?.fullName?.toLowerCase().includes(term) ||
          o.deliveryAddress?.phone?.toLowerCase().includes(term)
      )
    : recentOrders;

  // Revenue bar chart math
  const maxRev = Math.max(1000, ...monthlyRevenue.map((m) => m.revenue));
  const chartW = 540;
  const chartH = 210;
  const padL = 48;
  const padB = 28;
  const plotW = chartW - padL - 16;
  const plotH = chartH - padB - 20;
  const barStep = monthlyRevenue.length > 0 ? plotW / monthlyRevenue.length : 60;
  const barW = Math.min(42, barStep * 0.56);

  // Donut chart math
  const totalStatusOrders = ordersByStatus.reduce((sum, s) => sum + s.count, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  const maxPayAmount = Math.max(1, ...paymentMethods.map((p) => p.amount));

  return (
    <div>
      <div className="admin-panel-header">
        <div>
          <p className="page-header-kicker">EXECUTIVE ANALYTICS</p>
          <h2>Business Overview</h2>
        </div>
        <div className="inline-actions">
          <Link to="/admin/products" className="btn-primary btn-sm">
            + Manage Products
          </Link>
          <Link to="/admin/payments" className="btn-secondary btn-sm">
            Verify Payments ({stats.pendingPayments || 0})
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Total Revenue</div>
          <div className="stat-card-value">{formatBDT(stats.totalRevenue)}</div>
          <div className="stat-card-sub">Paid: {formatBDT(stats.paidRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Orders</div>
          <div className="stat-card-value">{stats.totalOrders || 0}</div>
          <div className="stat-card-sub">{stats.pendingOrders || 0} pending confirmation</div>
        </div>
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Customers &amp; Installers</div>
          <div className="stat-card-value">
            {stats.totalCustomers || 0} / {stats.totalLabours || 0}
          </div>
          <div className="stat-card-sub">{stats.pendingServiceRequests || 0} open service requests</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Catalogue &amp; Stock</div>
          <div className="stat-card-value">{stats.totalProducts || 0}</div>
          <div className="stat-card-sub">
            {stats.lowStockCount || 0} low stock · {stats.outOfStockCount || 0} out of stock
          </div>
        </div>
      </div>

      {/* Charts Row: Revenue Bar Chart + Order Status Donut */}
      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-card-header">
            <h3>6-Month Revenue Trend</h3>
            <span>BDT (Excluding Cancelled)</span>
          </div>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} className="svg-chart" role="img" aria-label="Monthly Revenue Chart">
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

            {monthlyRevenue.map((item, idx) => {
              const h = Math.max(2, (item.revenue / maxRev) * plotH);
              const x = padL + idx * barStep + (barStep - barW) / 2;
              const y = 20 + plotH - h;
              return (
                <g key={item.label}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx="2"
                    className="chart-bar-revenue"
                  />
                  {item.revenue > 0 && (
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="chart-bar-value"
                    >
                      {formatBDT(item.revenue)}
                    </text>
                  )}
                  <text
                    x={x + barW / 2}
                    y={chartH - 8}
                    textAnchor="middle"
                    className="chart-axis-text"
                  >
                    {item.label} ({item.orders})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="chart-card">
          <div className="chart-card-header">
            <h3>Orders by Status</h3>
            <span>Total: {totalStatusOrders}</span>
          </div>

          {totalStatusOrders === 0 ? (
            <p className="stat-card-sub">No order data available yet.</p>
          ) : (
            <div className="donut-layout">
              <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Order Status Breakdown">
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#eae4d8"
                  strokeWidth="18"
                />
                {ordersByStatus.map((seg) => {
                  const segLen = (seg.count / totalStatusOrders) * circumference;
                  const dashArray = `${segLen} ${circumference - segLen}`;
                  const dashOffset = -runningOffset;
                  runningOffset += segLen;
                  return (
                    <circle
                      key={seg.status}
                      cx="75"
                      cy="75"
                      r={radius}
                      fill="none"
                      stroke={STATUS_COLORS[seg.status] || "#656159"}
                      strokeWidth="18"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 75 75)"
                    />
                  );
                })}
                <text x="75" y="72" textAnchor="middle" className="chart-bar-value">
                  {totalStatusOrders}
                </text>
                <text x="75" y="88" textAnchor="middle" className="chart-axis-text">
                  Orders
                </text>
              </svg>

              <div className="donut-legend">
                {ordersByStatus.map((seg) => (
                  <div key={seg.status} className="donut-legend-item">
                    <span className="donut-legend-left">
                      <span className={`legend-dot ${STATUS_DOT_CLASSES[seg.status] || "dot-bronze"}`}></span>
                      <span>{seg.status}</span>
                    </span>
                    <strong>{seg.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Company / Brand-Wise Sales Chart */}
      <div className="chart-card">
        <div className="chart-card-header">
          <h3>Company / Brand-Wise Sales</h3>
          <span>Click any brand to open full details page →</span>
        </div>
        {brandSales.length === 0 ? (
          <p className="stat-card-sub">No brand sales data available yet.</p>
        ) : (
          <div className="payment-bars-list">
            {brandSales.map((b) => {
              const pct = Math.max(3, Math.round((b.totalSold / maxBrandSold) * 100));
              return (
                <Link
                  key={b.brand}
                  to={`/admin/brands/${encodeURIComponent(b.brand)}`}
                  className="brand-bar-btn"
                >
                  <div className="payment-bar-top">
                    <span>
                      <strong>{b.brand}</strong> ({b.productCount} products)
                    </span>
                    <span>
                      <strong>{b.totalSold} sold</strong> · {formatBDT(b.estimatedSalesValue)} →
                    </span>
                  </div>
                  <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="svg-progress">
                    <rect x="0" y="0" width="100" height="6" rx="3" className="svg-progress-track" />
                    <rect x="0" y="0" width={pct} height="6" rx="3" className="svg-progress-fill" />
                  </svg>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Breakdown + Top Products */}
      <div className="dashboard-split-row">
        <div className="chart-card">
          <div className="chart-card-header">
            <h3>Payment Methods</h3>
            <span>By Order Volume</span>
          </div>
          {paymentMethods.length === 0 ? (
            <p className="stat-card-sub">No payment records yet.</p>
          ) : (
            <div className="payment-bars-list">
              {paymentMethods.map((pm) => {
                const pct = Math.round((pm.amount / maxPayAmount) * 100);
                return (
                  <div key={pm.method} className="payment-bar-item">
                    <div className="payment-bar-top">
                      <span>
                        {PAYMENT_METHOD_LABELS[pm.method] || pm.method} ({pm.count})
                      </span>
                      <strong>{formatBDT(pm.amount)}</strong>
                    </div>
                    <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="svg-progress">
                      <rect x="0" y="0" width="100" height="6" rx="3" className="svg-progress-track" />
                      <rect x="0" y="0" width={pct} height="6" rx="3" className="svg-progress-fill" />
                    </svg>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="chart-card">
          <div className="chart-card-header">
            <h3>Top-Selling Products</h3>
            <Link to="/admin/inventory">Inventory →</Link>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Sold</th>
                  <th>Stock</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.name}</strong>
                      {p.brand && <div><small>{p.brand}</small></div>}
                    </td>
                    <td>{p.soldCount || 0}</td>
                    <td>{p.stock}</td>
                    <td>{formatBDT(p.discountPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card-box">
        <div className="admin-panel-header">
          <h3>Recent Orders</h3>
          <div className="inline-actions">
            <input
              type="text"
              className="admin-search-input"
              placeholder="Search order #, customer, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Link to="/admin/orders" className="btn-secondary btn-sm">
              All Orders
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecentOrders.map((o) => (
                <tr key={o._id}>
                  <td>
                    <Link to={`/orders/${o._id}`}><strong>{o.orderNumber}</strong></Link>
                  </td>
                  <td>{o.customer?.name || o.deliveryAddress?.fullName}</td>
                  <td>{formatBDT(o.total)}</td>
                  <td><StatusBadge status={o.paymentStatus} /></td>
                  <td><StatusBadge status={o.orderStatus} /></td>
                  <td>{formatDate(o.createdAt)}</td>
                </tr>
              ))}
              {filteredRecentOrders.length === 0 && (
                <tr>
                  <td colSpan="6">No matching orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
