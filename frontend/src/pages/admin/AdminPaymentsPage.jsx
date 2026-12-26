import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { paymentAPI } from "../../services/api";
import { formatBDT, formatDateTime } from "../../utils/format";
import "./AdminPages.css";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const loadPayments = async () => {
    const res = await paymentAPI.getAll({ status: statusFilter, limit: 50 });
    setPayments(res.payments || []);
  };

  useEffect(() => {
    loadPayments().catch(() => {});
  }, [statusFilter]);

  const handleVerify = async (paymentId, action) => {
    const note = action === "reject" ? window.prompt("Reason for rejection (optional):") || "" : "Verified";
    try {
      const res = await paymentAPI.verify(paymentId, action, note);
      setMsg(res.message);
      await loadPayments();
    } catch (err) {
      setMsg(err.message || "Verification failed.");
    }
  };

  const filteredPayments = search.trim()
    ? payments.filter((p) => {
        const term = search.trim().toLowerCase();
        return (
          p.order?.orderNumber?.toLowerCase().includes(term) ||
          p.customer?.name?.toLowerCase().includes(term) ||
          p.customer?.phone?.toLowerCase().includes(term) ||
          p.transactionId?.toLowerCase().includes(term) ||
          p.senderNumber?.toLowerCase().includes(term)
        );
      })
    : payments;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Payment Submissions &amp; Verification</h2>
        <div className="inline-actions">
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search order #, txn ID, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="compact-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="submitted">Pending Verification</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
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
              <th>Method</th>
              <th>Sender</th>
              <th>Txn ID</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.map((p) => (
              <tr key={p._id}>
                <td><strong>{p.order?.orderNumber || "-"}</strong></td>
                <td>{p.customer?.name} ({p.customer?.phone})</td>
                <td>{p.method.toUpperCase()}</td>
                <td>{p.senderNumber || "-"}</td>
                <td><code>{p.transactionId}</code></td>
                <td>{formatBDT(p.amount)}</td>
                <td><StatusBadge status={p.status} /></td>
                <td>{formatDateTime(p.createdAt)}</td>
                <td className="inline-actions">
                  {p.status === "submitted" && (
                    <>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => handleVerify(p._id, "verify")}
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        onClick={() => handleVerify(p._id, "reject")}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
