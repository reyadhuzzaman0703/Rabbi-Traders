import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { orderAPI, paymentAPI } from "../services/api";
import { formatBDT, formatDateTime, PAYMENT_METHOD_LABELS } from "../utils/format";
import "./OrdersPage.css";

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payForm, setPayForm] = useState({
    method: "bkash",
    senderNumber: "",
    transactionId: "",
    reference: "",
  });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const [orderRes, payRes, cfgRes] = await Promise.all([
        orderAPI.getById(orderId),
        paymentAPI.getOrderPayments(orderId),
        paymentAPI.getConfig(),
      ]);
      setOrder(orderRes.order);
      setPayments(payRes.payments || []);
      setPaymentConfig(cfgRes.config);
      if (["bkash", "nagad", "bank_transfer"].includes(orderRes.order.paymentMethod)) {
        setPayForm((prev) => ({ ...prev, method: orderRes.order.paymentMethod }));
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    setSubmitting(true);
    try {
      const res = await paymentAPI.submit({
        orderId: order._id,
        ...payForm,
      });
      setMessage({ type: "success", text: res.message });
      setPayForm({ ...payForm, senderNumber: "", transactionId: "", reference: "" });
      await loadOrder();
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Payment submission failed." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      await orderAPI.cancel(order._id, "Cancelled by customer");
      await loadOrder();
    } catch (err) {
      alert(err.message || "Could not cancel order.");
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <section className="page-section">
        <div className="container empty-state">
          <h2>Order Not Found</h2>
          <Link to="/orders" className="btn-primary">Back to My Orders</Link>
        </div>
      </section>
    );
  }

  const needsPaymentSubmission =
    order.orderStatus !== "Cancelled" &&
    order.paymentStatus !== "paid" &&
    order.paymentStatus !== "verified" &&
    order.paymentMethod !== "cash_on_delivery";

  return (
    <section className="page-section">
      <div className="container">
        <div className="action-bar no-print">
          <Link to="/orders" className="btn-secondary btn-sm">
            ← Back to Orders
          </Link>
          <button type="button" className="btn-primary btn-sm" onClick={() => window.print()}>
            Print / Download Invoice
          </button>
          {order.orderStatus === "Pending" && (
            <button type="button" className="btn-danger btn-sm" onClick={handleCancelOrder}>
              Cancel Order
            </button>
          )}
        </div>

        <div className="order-detail-grid">
          {/* Printable Invoice & Items */}
          <div className="invoice-box">
            <div className="invoice-header">
              <div>
                <p className="page-header-kicker">INVOICE &amp; ORDER SUMMARY</p>
                <h2>Rabbi Traders</h2>
                <p>Order #{order.orderNumber}</p>
                <small>Placed on {formatDateTime(order.createdAt)}</small>
              </div>
              <div>
                <StatusBadge status={order.orderStatus} />{" "}
                <StatusBadge status={order.paymentStatus} />
              </div>
            </div>

            <div className="form-group">
              <strong>Delivery Address:</strong>
              <div>{order.deliveryAddress.fullName} ({order.deliveryAddress.phone})</div>
              <div>
                {order.deliveryAddress.addressLine}
                {order.deliveryAddress.area ? `, ${order.deliveryAddress.area}` : ""},{" "}
                {order.deliveryAddress.city}
              </div>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, idx) => (
                    <tr key={idx}>
                      <td>
                        {item.name}
                        <br />
                        <small>{item.unit}</small>
                      </td>
                      <td>{formatBDT(item.unitPrice)}</td>
                      <td>{item.quantity}</td>
                      <td>{formatBDT(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>{formatBDT(order.subtotal)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Delivery Charge</span>
              <span>{formatBDT(order.deliveryCharge)}</span>
            </div>
            <div className="cart-summary-row cart-summary-total">
              <span>Grand Total</span>
              <span>{formatBDT(order.total)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Payment Method</span>
              <span>{PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}</span>
            </div>
          </div>

          {/* Right Column: Payment Submission & Tracking Timeline */}
          <div className="no-print">
            {needsPaymentSubmission && (
              <div className="card-box">
                <h3>Submit Payment Details</h3>
                {message.text && (
                  <div className={`alert alert-${message.type}`}>{message.text}</div>
                )}

                {paymentConfig && (
                  <div className="payment-instructions-box">
                    {payForm.method === "bkash" && (
                      <>
                        <strong>bKash: {paymentConfig.bkash.accountNumber}</strong>
                        <p>{paymentConfig.bkash.instructions}</p>
                      </>
                    )}
                    {payForm.method === "nagad" && (
                      <>
                        <strong>Nagad: {paymentConfig.nagad.accountNumber}</strong>
                        <p>{paymentConfig.nagad.instructions}</p>
                      </>
                    )}
                    {payForm.method === "bank_transfer" && (
                      <>
                        <strong>
                          {paymentConfig.bankTransfer.bankName} ({paymentConfig.bankTransfer.accountNumber})
                        </strong>
                        <p>{paymentConfig.bankTransfer.instructions}</p>
                      </>
                    )}
                  </div>
                )}

                <form onSubmit={handlePaymentSubmit}>
                  <div className="form-group">
                    <label>Method</label>
                    <select
                      className="form-control"
                      value={payForm.method}
                      onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                    >
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="bank_transfer">Bank Transfer</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Sender Mobile / Account Number</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="01XXXXXXXXX"
                      value={payForm.senderNumber}
                      onChange={(e) => setPayForm({ ...payForm, senderNumber: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Transaction ID *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      placeholder="e.g. 9G7H2K1L8M"
                      value={payForm.transactionId}
                      onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn-primary full-width-btn" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit for Verification"}
                  </button>
                </form>
              </div>
            )}

            {payments.length > 0 && (
              <div className="card-box">
                <h3>Payment Records</h3>
                {payments.map((p) => (
                  <div key={p._id} className="cart-summary-row">
                    <span>
                      {p.method.toUpperCase()} · {p.transactionId}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                ))}
              </div>
            )}

            <div className="card-box">
              <h3>Order Tracking Timeline</h3>
              <ul className="timeline-list">
                {(order.statusHistory || []).map((entry, idx) => (
                  <li key={idx} className="timeline-item">
                    <strong>{entry.status}</strong>
                    <div>{entry.note}</div>
                    <span className="timeline-meta">{formatDateTime(entry.updatedAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
