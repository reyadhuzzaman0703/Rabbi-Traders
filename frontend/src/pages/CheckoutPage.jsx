import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { orderAPI, paymentAPI } from "../services/api";
import { formatBDT } from "../utils/format";
import "./CheckoutPage.css";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: user?.name || "",
    phone: user?.phone || "",
    addressLine: "",
    area: "",
    city: "Dhaka",
    district: "",
    notes: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [idempotencyKey] = useState(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    paymentAPI.getConfig().then((res) => setPaymentConfig(res.config)).catch(() => {});
  }, []);

  const estimatedDelivery =
    cart.subtotal >= 50000
      ? 0
      : ["dhaka", "jessore", "jashore"].includes(address.city.toLowerCase().trim())
        ? 150
        : 350;

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await orderAPI.create({
        deliveryAddress: address,
        paymentMethod,
        idempotencyKey,
      });
      await refreshCart();
      navigate(`/orders/${res.order._id}`, { replace: true });
    } catch (err) {
      setError(err.message || "Failed to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <section className="page-section">
        <div className="container empty-state">
          <h2>Your cart is empty</h2>
          <p>Add products to your cart before proceeding to checkout.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <p className="page-header-kicker">CHECKOUT</p>
          <h1>Delivery &amp; Payment</h1>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="checkout-grid" onSubmit={handleSubmitOrder}>
          <div className="card-box">
            <h3>Delivery Information</h3>
            <div className="form-group">
              <label>Recipient Full Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={address.fullName}
                onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Bangladeshi Mobile Number *</label>
              <input
                type="text"
                className="form-control"
                placeholder="01XXXXXXXXX"
                required
                value={address.phone}
                onChange={(e) => setAddress({ ...address, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Street Address / House &amp; Road *</label>
              <input
                type="text"
                className="form-control"
                required
                value={address.addressLine}
                onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
              />
            </div>

            <div className="price-range-row">
              <div className="form-group">
                <label>Area / Thana</label>
                <input
                  type="text"
                  className="form-control"
                  value={address.area}
                  onChange={(e) => setAddress({ ...address, area: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>City *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Delivery Notes (Optional)</label>
              <textarea
                rows="2"
                className="form-control"
                value={address.notes}
                onChange={(e) => setAddress({ ...address, notes: e.target.value })}
              ></textarea>
            </div>

            <h3>Payment Method</h3>
            <div className="payment-methods-list">
              {[
                { id: "cash_on_delivery", label: "Cash on Delivery" },
                { id: "bkash", label: "bKash (QR / Send Money)" },
                { id: "nagad", label: "Nagad (QR / Send Money)" },
                { id: "bank_transfer", label: "Bank Transfer" },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`payment-option ${paymentMethod === m.id ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={m.id}
                    checked={paymentMethod === m.id}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <span>{m.label}</span>
                </label>
              ))}
            </div>

            {paymentConfig && paymentMethod === "bkash" && (
              <div className="payment-instructions-box">
                <strong>bKash Number: {paymentConfig.bkash.accountNumber}</strong>
                <p>{paymentConfig.bkash.instructions}</p>
              </div>
            )}
            {paymentConfig && paymentMethod === "nagad" && (
              <div className="payment-instructions-box">
                <strong>Nagad Number: {paymentConfig.nagad.accountNumber}</strong>
                <p>{paymentConfig.nagad.instructions}</p>
              </div>
            )}
            {paymentConfig && paymentMethod === "bank_transfer" && (
              <div className="payment-instructions-box">
                <strong>
                  {paymentConfig.bankTransfer.bankName} — {paymentConfig.bankTransfer.accountNumber}
                </strong>
                <p>{paymentConfig.bankTransfer.instructions}</p>
              </div>
            )}
          </div>

          <aside className="card-box">
            <h3>Order Summary</h3>
            {cart.items.map((item) => (
              <div key={item.product._id} className="cart-summary-row">
                <span>
                  {item.product.name} × {item.quantity}
                </span>
                <span>
                  {formatBDT((item.product.discountPrice ?? item.product.originalPrice) * item.quantity)}
                </span>
              </div>
            ))}
            <hr />
            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>{formatBDT(cart.subtotal)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Delivery Charge</span>
              <span>{estimatedDelivery === 0 ? "Free" : formatBDT(estimatedDelivery)}</span>
            </div>
            <div className="cart-summary-row cart-summary-total">
              <span>Total</span>
              <span>{formatBDT(cart.subtotal + estimatedDelivery)}</span>
            </div>

            <button type="submit" className="btn-primary full-width-btn" disabled={submitting}>
              {submitting ? "Placing Order..." : "Confirm Order"}
            </button>
          </aside>
        </form>
      </div>
    </section>
  );
}
