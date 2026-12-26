import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge";
import { productAPI } from "../../services/api";
import { formatBDT, formatDate } from "../../utils/format";
import "./AdminPages.css";

export default function AdminBrandDetailPage() {
  const { brandName } = useParams();
  const decodedBrand = decodeURIComponent(brandName || "");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    productAPI
      .getAll({
        brand: decodedBrand,
        includeInactive: "true",
        sort: "bestselling",
        limit: 50,
      })
      .then((res) => setProducts(res.products || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [decodedBrand]);

  const totalSold = products.reduce((sum, p) => sum + (p.soldCount || 0), 0);
  const totalRevenue = products.reduce(
    (sum, p) => sum + (p.soldCount || 0) * (p.discountPrice ?? p.originalPrice ?? 0),
    0
  );
  const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
  const lowOrOutCount = products.filter(
    (p) => p.stock === 0 || p.stock <= (p.lowStockThreshold ?? 5)
  ).length;

  const filteredProducts = search.trim()
    ? products.filter((p) => {
        const term = search.trim().toLowerCase();
        return (
          p.name?.toLowerCase().includes(term) ||
          p.sku?.toLowerCase().includes(term) ||
          p.subcategory?.name?.toLowerCase().includes(term) ||
          p.material?.toLowerCase().includes(term) ||
          p.color?.toLowerCase().includes(term)
        );
      })
    : products;

  return (
    <div>
      <div className="admin-panel-header">
        <div>
          <p className="page-header-kicker">COMPANY / BRAND DETAILS</p>
          <h2>{decodedBrand}</h2>
        </div>
        <div className="inline-actions">
          <Link to="/admin" className="btn-secondary btn-sm">
            ← Back to Overview
          </Link>
          <Link to="/admin/products" className="btn-primary btn-sm">
            Manage Products
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Total Products</div>
          <div className="stat-card-value">{products.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Total Units Sold</div>
          <div className="stat-card-value">{totalSold}</div>
        </div>
        <div className="stat-card stat-card-gold">
          <div className="stat-card-label">Estimated Sales</div>
          <div className="stat-card-value">{formatBDT(totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Total Stock / Alerts</div>
          <div className="stat-card-value">
            {totalStock} / {lowOrOutCount}
          </div>
          <div className="stat-card-sub">{lowOrOutCount} low or out-of-stock items</div>
        </div>
      </div>

      <div className="card-box">
        <div className="admin-panel-header">
          <h3>All Selling Items &amp; Full Specifications ({filteredProducts.length})</h3>
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search item, SKU, material, color..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="page-loader">
            <div className="spinner"></div>
            <p>Loading brand products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <p>No products found for {decodedBrand}.</p>
        ) : (
          <div className="cat-products-list">
            {filteredProducts.map((p) => {
              const threshold = p.lowStockThreshold ?? 5;
              const stockCondition =
                p.stock === 0
                  ? "Out of Stock"
                  : p.stock <= threshold
                    ? "Low Stock"
                    : "In Stock";
              const estRevenue = (p.soldCount || 0) * (p.discountPrice ?? p.originalPrice ?? 0);

              return (
                <div key={p._id} className="cat-product-card">
                  <div className="cat-product-thumb">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt={p.name} />
                    ) : (
                      <span>No Image</span>
                    )}
                  </div>

                  <div>
                    <div className="inline-actions">
                      <strong>{p.name}</strong>
                      <StatusBadge status={p.isActive ? "active" : "inactive"} />
                      <StatusBadge
                        status={
                          stockCondition === "In Stock"
                            ? "Delivered"
                            : stockCondition === "Low Stock"
                              ? "Pending"
                              : "Cancelled"
                        }
                      />
                    </div>

                    {p.description && <p>{p.description}</p>}

                    <div className="cat-product-specs">
                      <span>SKU: <strong>{p.sku || "-"}</strong></span>
                      <span>Subcategory: <strong>{p.subcategory?.name || "-"}</strong></span>
                      <span>Units Sold: <strong>{p.soldCount || 0} {p.unit || "Piece"}</strong></span>
                      <span>Est. Revenue: <strong>{formatBDT(estRevenue)}</strong></span>
                      <span>Regular Price: <strong>{formatBDT(p.originalPrice)}</strong></span>
                      <span>Discount: <strong>{p.discountPercentage || 0}%</strong></span>
                      <span>Selling Price: <strong>{formatBDT(p.discountPrice)} / {p.unit || "Piece"}</strong></span>
                      <span>Current Stock: <strong>{p.stock} ({stockCondition})</strong></span>
                      {p.dimensions && <span>Dimensions: <strong>{p.dimensions}</strong></span>}
                      {p.material && <span>Material: <strong>{p.material}</strong></span>}
                      {p.color && <span>Color: <strong>{p.color}</strong></span>}
                      {p.warranty && <span>Warranty: <strong>{p.warranty}</strong></span>}
                      {p.tileSpecs?.isTile && p.tileSpecs?.coveragePerBox && (
                        <span>
                          Tile Box Coverage: <strong>{p.tileSpecs.coveragePerBox} sq.ft</strong> ({p.tileSpecs.piecesPerBox || "-"} pcs/box)
                        </span>
                      )}
                      <span>Added: <strong>{formatDate(p.createdAt)}</strong></span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
