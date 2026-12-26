import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge";
import { orderAPI } from "../../services/api";
import { formatBDT, formatDate, PAYMENT_METHOD_LABELS } from "../../utils/format";
import "./AdminPages.css";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Delivery",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const loadOrders = async () => {
    const res = await orderAPI.getAll({ orderStatus: statusFilter, limit: 50 });
    setOrders(res.orders || []);
  };

  useEffect(() => {
    loadOrders().catch(() => {});
  }, [statusFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    setMsg("");
    try {
      const res = await orderAPI.updateStatus(orderId, newStatus);
      setMsg(res.message);
      await loadOrders();
    } catch (err) {
      setMsg(err.message || "Could not update order status.");
    }
  };

  const filteredOrders = search.trim()
    ? orders.filter((o) => {
        const term = search.trim().toLowerCase();
        return (
          o.orderNumber?.toLowerCase().includes(term) ||
          o.deliveryAddress?.fullName?.toLowerCase().includes(term) ||
          o.deliveryAddress?.phone?.toLowerCase().includes(term) ||
          o.paymentMethod?.toLowerCase().includes(term)
        );
      })
    : orders;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Orders Management</h2>
        <div className="inline-actions">
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search order #, name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="compact-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Order Status</th>
              <th>Date</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((o) => (
              <tr key={o._id}>
                <td>
                  <Link to={`/orders/${o._id}`}><strong>{o.orderNumber}</strong></Link>
                </td>
                <td>
                  {o.deliveryAddress?.fullName}
                  <div><small>{o.deliveryAddress?.phone}</small></div>
                </td>
                <td>{formatBDT(o.total)}</td>
                <td>
                  {PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod}{" "}
                  <StatusBadge status={o.paymentStatus} />
                </td>
                <td><StatusBadge status={o.orderStatus} /></td>
                <td>{formatDate(o.createdAt)}</td>
                <td>
                  <select
                    className="compact-select"
                    value={o.orderStatus}
                    disabled={o.orderStatus === "Cancelled"}
                    onChange={(e) => handleStatusChange(o._id, e.target.value)}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
