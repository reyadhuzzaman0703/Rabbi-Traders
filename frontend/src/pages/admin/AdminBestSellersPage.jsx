import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge";
import { productAPI } from "../../services/api";
import { formatBDT } from "../../utils/format";
import "./AdminPages.css";

export default function AdminBestSellersPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const loadProducts = async () => {
    try {
      const res = await productAPI.getAll({
        includeInactive: "true",
        sort: "bestselling",
        limit: 50,
      });
      setProducts(res.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleToggleBestSeller = async (p) => {
    setMsg("");
    try {
      const nextVal = !p.isBestSeller;
      await productAPI.update(p._id, { isBestSeller: nextVal });
      setMsg(
        nextVal
          ? `"${p.name}" is now shown as Best Selling on the customer storefront.`
          : `"${p.name}" removed from storefront Best Selling.`
      );
      await loadProducts();
    } catch (err) {
      setMsg(err.message || "Could not update Best Seller status.");
    }
  };

  const selectedBestSellers = products.filter((p) => p.isBestSeller && p.isActive);

  const term = search.trim().toLowerCase();
  const filteredProducts = products.filter((p) => {
    if (filterMode === "selected" && !p.isBestSeller) return false;
    if (filterMode === "unselected" && p.isBestSeller) return false;
    if (!term) return true;
    return (
      p.name?.toLowerCase().includes(term) ||
      p.brand?.toLowerCase().includes(term) ||
      p.sku?.toLowerCase().includes(term) ||
      p.subcategory?.name?.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner"></div>
        <p>Loading products...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="admin-panel-header">
        <div>
          <p className="page-header-kicker">STOREFRONT CURATION</p>
          <h2>Show Best Sell (Customer Storefront)</h2>
        </div>
        <div className="inline-actions">
          <Link to="/products?bestSeller=true" className="btn-secondary btn-sm">
            Preview Storefront Best Sellers →
          </Link>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {/* Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Shown to Customers</div>
          <div className="stat-card-value">{selectedBestSellers.length}</div>
          <div className="stat-card-sub">Active Best Selling products on storefront</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Total Catalogue</div>
          <div className="stat-card-value">{products.length}</div>
          <div className="stat-card-sub">Real sales &amp; analytics remain unchanged</div>
        </div>
      </div>

      {/* Currently Active Best Sellers */}
      <div className="card-box">
        <div className="admin-panel-header">
          <h3>Currently Shown on Storefront ({selectedBestSellers.length})</h3>
        </div>
        {selectedBestSellers.length === 0 ? (
          <p className="stat-card-sub">
            No products selected yet. Choose products below to display them in the customer storefront&apos;s Best-Selling section.
          </p>
        ) : (
          <div className="cat-products-list">
            {selectedBestSellers.map((p) => (
              <div key={p._id} className="cat-product-card">
                <div className="cat-product-thumb">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} />
                  ) : (
                    <span>No Image</span>
                  )}
                </div>
                <div className="admin-panel-header">
                  <div>
                    <strong>{p.name}</strong>
                    <div className="cat-product-specs">
                      <span>Brand: <strong>{p.brand || "-"}</strong></span>
                      <span>Price: <strong>{formatBDT(p.discountPrice)} / {p.unit || "Piece"}</strong></span>
                      <span>Real Sold: <strong>{p.soldCount || 0}</strong></span>
                      <span>Stock: <strong>{p.stock}</strong></span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => handleToggleBestSeller(p)}
                  >
                    Remove from Best Sell
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Products Picker */}
      <div className="card-box">
        <div className="admin-panel-header">
          <h3>Select Products to Show as Best Sell ({filteredProducts.length})</h3>
          <div className="inline-actions">
            <input
              type="text"
              className="admin-search-input"
              placeholder="Search product, brand, SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="compact-select"
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
            >
              <option value="all">All Products</option>
              <option value="selected">Selected Only</option>
              <option value="unselected">Not Selected</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Brand</th>
                <th>Price</th>
                <th>Real Sold</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Storefront Best Sell</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.sku && <div><small>SKU: {p.sku}</small></div>}
                  </td>
                  <td>{p.brand || "-"}</td>
                  <td>{formatBDT(p.discountPrice)} / {p.unit || "Piece"}</td>
                  <td><strong>{p.soldCount || 0}</strong></td>
                  <td>{p.stock}</td>
                  <td><StatusBadge status={p.isActive ? "active" : "inactive"} /></td>
                  <td>
                    <button
                      type="button"
                      className={p.isBestSeller ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                      disabled={!p.isActive && !p.isBestSeller}
                      onClick={() => handleToggleBestSeller(p)}
                    >
                      {p.isBestSeller ? "★ Shown (Click to Hide)" : "+ Show Best Sell"}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="7">No matching products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
