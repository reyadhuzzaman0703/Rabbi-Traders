import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { productAPI } from "../services/api";
import { formatBDT } from "../utils/format";
import "./CartPage.css";

export default function CartPage() {
  const { cart, loading, updateItem, removeItem, clear } = useCart();
  const [extras, setExtras] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    productAPI
      .getAll({ sort: "bestselling", inStock: "true", limit: 12 })
      .then((res) => setExtras(res.products || []))
      .catch(() => setExtras([]));
  }, []);

  const handleQtyChange = async (productId, newQty) => {
    if (newQty < 1) return;
    try {
      await updateItem(productId, newQty);
    } catch (err) {
      alert(err.message || "Could not update quantity.");
    }
  };

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Loading your cart...</p>
      </div>
    );
  }

  const cartProductIds = new Set((cart.items || []).map((i) => i.product?._id));
  const recommendedExtras = extras.filter((p) => !cartProductIds.has(p._id)).slice(0, 4);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <p className="page-header-kicker">SHOPPING BAG</p>
          <h1>Your Cart ({cart.totalItems || 0} items)</h1>
        </div>

        {!cart.items || cart.items.length === 0 ? (
          <div className="empty-state">
            <h3>Your shopping cart is empty</h3>
            <p>Explore our tiles, sanitaryware, and bathroom fittings to get started.</p>
            <Link to="/products" className="btn-primary">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items-list">
              {cart.items.map((item) => {
                const p = item.product;
                const unitPrice = p.discountPrice ?? p.originalPrice;
                const thumb = p.images?.[0];
                return (
                  <div key={p._id} className="cart-item-row">
                    <div className="cart-item-left">
                      <div className="cart-item-thumb">
                        {thumb ? <img src={thumb} alt={p.name} /> : <span>{p.brand || "RT"}</span>}
                      </div>
                      <div className="cart-item-info">
                        <h3>
                          <Link to={`/products/${p.slug || p._id}`}>{p.name}</Link>
                        </h3>
                        <div className="cart-item-meta">
                          {formatBDT(unitPrice)} / {p.unit || "Piece"} · Stock: {p.stock}
                        </div>
                      </div>
                    </div>

                    <div className="cart-item-actions">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(p._id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(p._id, item.quantity + 1)}
                          disabled={item.quantity >= p.stock}
                        >
                          +
                        </button>
                      </div>

                      <strong>{formatBDT(unitPrice * item.quantity)}</strong>

                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => removeItem(p._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              <div>
                <button type="button" className="btn-secondary btn-sm" onClick={clear}>
                  Clear Cart
                </button>
              </div>
            </div>

            <aside className="card-box">
              <h3>Order Summary</h3>
              <div className="cart-summary-row">
                <span>Original Total</span>
                <span>{formatBDT(cart.originalTotal)}</span>
              </div>
              <div className="cart-summary-row">
                <span>Discount Savings</span>
                <span>−{formatBDT(cart.totalDiscount)}</span>
              </div>
              <div className="cart-summary-row cart-summary-total">
                <span>Subtotal</span>
                <span>{formatBDT(cart.subtotal)}</span>
              </div>
              <button
                type="button"
                className="btn-primary full-width-btn"
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
              </button>
            </aside>
          </div>
        )}

        {recommendedExtras.length > 0 && (
          <div className="cart-extras-section">
            <div className="cart-extras-header">
              <p className="page-header-kicker">ESSENTIAL ADD-ONS</p>
              <h2>Complete Your Bathroom — Add Extra Products</h2>
              <p>Frequently paired faucets, valves, accessories, and sanitaryware fittings.</p>
            </div>
            <div className="cart-extras-grid">
              {recommendedExtras.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
