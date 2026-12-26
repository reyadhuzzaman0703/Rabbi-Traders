import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { adminAPI, productAPI } from "../services/api";
import { formatBDT } from "../utils/format";
import "./ProductDetailPage.css";

export default function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeImage, setActiveImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [areaSqFt, setAreaSqFt] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [enquiryForm, setEnquiryForm] = useState({ name: "", phone: "", message: "" });
  const [enquiryMsg, setEnquiryMsg] = useState("");

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      try {
        const res = await productAPI.getByIdOrSlug(idOrSlug);
        const prod = res.product;
        setProduct(prod);
        setActiveImage(prod.images?.[0] || "");
        setQuantity(1);

        if (prod.subcategory?._id) {
          const relRes = await productAPI.getAll({
            subcategory: prod.subcategory._id,
            limit: 4,
          });
          setRelated((relRes.products || []).filter((p) => p._id !== prod._id).slice(0, 3));
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <section className="page-section">
        <div className="container empty-state">
          <h2>Product Not Found</h2>
          <Link to="/products" className="btn-primary">
            Back to Catalogue
          </Link>
        </div>
      </section>
    );
  }

  const sellingPrice = product.discountPrice ?? product.originalPrice;
  const hasDiscount = sellingPrice < product.originalPrice;
  const coveragePerBox = product.tileSpecs?.coveragePerBox;

  const handleCalculateBoxes = () => {
    const area = Number(areaSqFt);
    if (!area || area <= 0 || !coveragePerBox) return;
    const boxes = Math.ceil(area / coveragePerBox);
    setQuantity(Math.min(product.stock || boxes, boxes));
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setFeedback({ type: "", text: "" });
    try {
      await addItem(product._id, quantity);
      setFeedback({ type: "success", text: "Added to your shopping cart." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not add to cart." });
    }
  };

  const handleEnquiry = async (e) => {
    e.preventDefault();
    try {
      const res = await adminAPI.submitEnquiry({
        ...enquiryForm,
        subject: `Product Enquiry: ${product.name}`,
        productId: product._id,
      });
      setEnquiryMsg(res.message);
      setEnquiryForm({ name: "", phone: "", message: "" });
    } catch (err) {
      setEnquiryMsg(err.message || "Failed to send enquiry.");
    }
  };

  const specEntries = product.specifications ? Object.entries(product.specifications) : [];

  return (
    <section className="page-section">
      <div className="container">
        <div className="detail-breadcrumb">
          <Link to="/">Home</Link> / <Link to="/products">Products</Link> /{" "}
          <span>{product.name}</span>
        </div>

        <div className="product-detail-grid">
          <div>
            <div className="gallery-main">
              {activeImage ? (
                <img src={activeImage} alt={product.name} />
              ) : (
                <div className="product-card-placeholder">
                  <span>{product.brand || "Rabbi Traders"}</span>
                  <small>{product.name}</small>
                </div>
              )}
            </div>

            {product.images?.length > 1 && (
              <div className="gallery-thumbs">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`gallery-thumb-btn ${activeImage === img ? "active" : ""}`}
                    onClick={() => setActiveImage(img)}
                  >
                    <img src={img} alt={`${product.name} ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="detail-brand">
              {product.brand || "Rabbi Traders"} · {product.subcategory?.name}
            </div>
            <h1 className="detail-title">{product.name}</h1>

            <div className="detail-price-box">
              <span className="detail-price-now">{formatBDT(sellingPrice)}</span>
              {hasDiscount && (
                <span className="detail-price-old">{formatBDT(product.originalPrice)}</span>
              )}
              <span className="detail-unit-label">/ {product.unit || "Piece"}</span>
            </div>

            <div className="detail-stock">
              {product.stock > 0
                ? `In Stock (${product.stock} ${product.unit || "Piece"}s available)`
                : "Currently Out of Stock"}
            </div>

            {product.description && <p>{product.description}</p>}

            {product.tileSpecs?.isTile && coveragePerBox > 0 && (
              <div className="tile-calc-box">
                <h4>Tile Box Calculator ({coveragePerBox} sq.ft / box)</h4>
                <div className="tile-calc-row">
                  <input
                    type="number"
                    className="form-control"
                    placeholder="Enter room area in sq.ft"
                    value={areaSqFt}
                    onChange={(e) => setAreaSqFt(e.target.value)}
                  />
                  <button type="button" className="btn-secondary btn-sm" onClick={handleCalculateBoxes}>
                    Calculate Boxes
                  </button>
                </div>
              </div>
            )}

            {feedback.text && (
              <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>
            )}

            <div className="qty-cart-row">
              <div className="qty-stepper">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="btn-primary"
                disabled={product.stock === 0}
                onClick={handleAddToCart}
              >
                {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
              </button>
            </div>

            <table className="specs-table">
              <tbody>
                {product.sku && (
                  <tr>
                    <th>SKU</th>
                    <td>{product.sku}</td>
                  </tr>
                )}
                {product.dimensions && (
                  <tr>
                    <th>Dimensions</th>
                    <td>{product.dimensions}</td>
                  </tr>
                )}
                {product.material && (
                  <tr>
                    <th>Material</th>
                    <td>{product.material}</td>
                  </tr>
                )}
                {product.color && (
                  <tr>
                    <th>Color / Finish</th>
                    <td>{product.color}</td>
                  </tr>
                )}
                {product.warranty && (
                  <tr>
                    <th>Warranty</th>
                    <td>{product.warranty}</td>
                  </tr>
                )}
                {specEntries.map(([key, val]) => (
                  <tr key={key}>
                    <th>{key}</th>
                    <td>{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="detail-extra-section">
          <h3>Have a Question About This Product?</h3>
          {enquiryMsg && <div className="alert alert-info">{enquiryMsg}</div>}
          <form className="card-box" onSubmit={handleEnquiry}>
            <div className="price-range-row">
              <div className="form-group">
                <label>Your Name *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={enquiryForm.name}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Mobile Number *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={enquiryForm.phone}
                  onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Question / Bulk Requirement *</label>
              <textarea
                rows="2"
                className="form-control"
                required
                value={enquiryForm.message}
                onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
              ></textarea>
            </div>
            <button type="submit" className="btn-secondary btn-sm">
              Submit Product Enquiry
            </button>
          </form>
        </div>

        {related.length > 0 && (
          <div className="detail-extra-section">
            <h3>Related Products</h3>
            <div className="products-grid-4">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
