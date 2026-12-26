import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { formatBDT } from "../utils/format";
import "./ProductCard.css";

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice < product.originalPrice;
  const sellingPrice = product.discountPrice ?? product.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.originalPrice - sellingPrice) / product.originalPrice) * 100
      )
    : 0;

  const imageUrl =
    Array.isArray(product.images) && product.images.length > 0 && product.images[0]
      ? product.images[0]
      : null;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setAdding(true);
    try {
      await addItem(product._id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch (err) {
      alert(err.message || "Could not add to cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card">
      <Link
        to={`/products/${product.slug || product._id}`}
        className="product-card-media"
      >
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="product-card-placeholder">
            <span>{product.brand || "Rabbi Traders"}</span>
            <small>{product.subcategory?.name || "Sanitary & Tiles"}</small>
          </div>
        )}
        {discountPct > 0 && (
          <span className="product-discount-badge">-{discountPct}%</span>
        )}
        {product.stock === 0 && (
          <span className="product-stock-badge">Out of Stock</span>
        )}
      </Link>

      <div className="product-card-body">
        <div className="product-card-meta">
          {product.subcategory?.name || "Collection"}
          {product.brand ? ` · ${product.brand}` : ""}
        </div>

        <Link
          to={`/products/${product.slug || product._id}`}
          className="product-card-title"
        >
          {product.name}
        </Link>

        <div className="product-card-unit">
          Per {product.unit || "Piece"}
          {product.dimensions ? ` · ${product.dimensions}` : ""}
        </div>

        <div className="product-card-footer">
          <div className="product-price-group">
            <span className="product-price-current">
              {formatBDT(sellingPrice)}
            </span>
            {hasDiscount && (
              <span className="product-price-old">
                {formatBDT(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn-primary btn-sm"
            disabled={product.stock === 0 || adding}
            onClick={handleAddToCart}
          >
            {added ? "Added" : adding ? "..." : product.stock === 0 ? "Sold Out" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
