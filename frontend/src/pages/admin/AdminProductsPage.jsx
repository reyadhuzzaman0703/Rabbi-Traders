import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { categoryAPI, productAPI } from "../../services/api";
import { formatBDT } from "../../utils/format";
import "./AdminPages.css";

const INITIAL_FORM = {
  name: "",
  sku: "",
  subcategory: "",
  brand: "",
  unit: "Piece",
  originalPrice: "",
  discountPercentage: "0",
  stock: "10",
  dimensions: "",
  material: "",
  color: "",
  warranty: "",
  description: "",
  imagesText: "",
  isFeatured: false,
  isBestSeller: false,
  isTile: false,
  coveragePerBox: "",
  piecesPerBox: "",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [mainCategories, setMainCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [activeMainCat, setActiveMainCat] = useState("all");
  const [activeSubCat, setActiveSubCat] = useState("all");
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        productAPI.getAll({ includeInactive: "true", limit: 50 }),
        categoryAPI.getAll({ includeInactive: "true" }),
      ]);
      const allCats = catRes.categories || [];
      const mains = allCats.filter((c) => !c.parent);
      const subs = allCats.filter((c) => c.parent !== null);
      setProducts(prodRes.products || []);
      setMainCategories(mains);
      setSubcategories(subs);
      setActiveMainCat((prev) => (prev === "all" && mains.length > 0 ? mains[0]._id : prev));
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    const payload = {
      name: form.name,
      sku: form.sku || undefined,
      subcategory: form.subcategory,
      brand: form.brand,
      unit: form.unit,
      originalPrice: Number(form.originalPrice),
      discountPercentage: Number(form.discountPercentage) || 0,
      stock: Number(form.stock) || 0,
      dimensions: form.dimensions,
      material: form.material,
      color: form.color,
      warranty: form.warranty,
      description: form.description,
      images: form.imagesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      tileSpecs: {
        isTile: form.isTile,
        coveragePerBox: form.coveragePerBox ? Number(form.coveragePerBox) : undefined,
        piecesPerBox: form.piecesPerBox ? Number(form.piecesPerBox) : undefined,
      },
    };

    try {
      if (editingId) {
        await productAPI.update(editingId, payload);
        setMsg({ type: "success", text: "Product updated." });
      } else {
        await productAPI.create(payload);
        setMsg({ type: "success", text: "Product created." });
      }
      setForm(INITIAL_FORM);
      setEditingId(null);
      setShowForm(false);
      await loadData();
    } catch (err) {
      setMsg({ type: "error", text: err.message || "Failed to save product." });
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || "",
      sku: p.sku || "",
      subcategory: p.subcategory?._id || p.subcategory || "",
      brand: p.brand || "",
      unit: p.unit || "Piece",
      originalPrice: String(p.originalPrice ?? ""),
      discountPercentage: String(p.discountPercentage ?? 0),
      stock: String(p.stock ?? 0),
      dimensions: p.dimensions || "",
      material: p.material || "",
      color: p.color || "",
      warranty: p.warranty || "",
      description: p.description || "",
      imagesText: (p.images || []).join(", "),
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      isTile: Boolean(p.tileSpecs?.isTile),
      coveragePerBox: String(p.tileSpecs?.coveragePerBox ?? ""),
      piecesPerBox: String(p.tileSpecs?.piecesPerBox ?? ""),
    });
    setShowForm(true);
  };

  const handleToggleStatus = async (p) => {
    await productAPI.toggleStatus(p._id, !p.isActive);
    await loadData();
  };

  const handleToggleBestSeller = async (p) => {
    await productAPI.update(p._id, { isBestSeller: !p.isBestSeller });
    await loadData();
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    await productAPI.remove(p._id);
    await loadData();
  };

  const selectedProduct = editingId
    ? products.find((p) => p._id === editingId) || null
    : null;

  const previewOriginalPrice = Number(form.originalPrice) || 0;
  const previewDiscountPct = Math.min(100, Math.max(0, Number(form.discountPercentage) || 0));
  const previewSellingPrice = Math.round(
    previewOriginalPrice - (previewOriginalPrice * previewDiscountPct) / 100
  );
  const previewImages = form.imagesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const previewSubcatName =
    subcategories.find((s) => s._id === form.subcategory)?.name || "Unselected";

  const diffRows = selectedProduct
    ? [
        {
          label: "Name",
          oldVal: selectedProduct.name || "-",
          newVal: form.name.trim() || "-",
        },
        {
          label: "Subcategory",
          oldVal: selectedProduct.subcategory?.name || "-",
          newVal: previewSubcatName,
        },
        {
          label: "Brand",
          oldVal: selectedProduct.brand || "-",
          newVal: form.brand.trim() || "-",
        },
        {
          label: "Regular Price",
          oldVal: formatBDT(selectedProduct.originalPrice),
          newVal: formatBDT(previewOriginalPrice),
        },
        {
          label: "Discount %",
          oldVal: `${selectedProduct.discountPercentage || 0}%`,
          newVal: `${previewDiscountPct}%`,
        },
        {
          label: "Selling Price",
          oldVal: formatBDT(selectedProduct.discountPrice),
          newVal: formatBDT(previewSellingPrice),
        },
        {
          label: "Stock",
          oldVal: `${selectedProduct.stock} ${selectedProduct.unit || "Piece"}`,
          newVal: `${Number(form.stock) || 0} ${form.unit}`,
        },
        {
          label: "Dimensions",
          oldVal: selectedProduct.dimensions || "-",
          newVal: form.dimensions.trim() || "-",
        },
        {
          label: "Material",
          oldVal: selectedProduct.material || "-",
          newVal: form.material.trim() || "-",
        },
        {
          label: "Featured",
          oldVal: selectedProduct.isFeatured ? "Yes" : "No",
          newVal: form.isFeatured ? "Yes" : "No",
        },
      ]
    : [];

  const getProductParentId = (p) =>
    p.subcategory?.parent?._id || p.subcategory?.parent || "";

  const typeScopedProducts = products.filter((p) => {
    if (activeMainCat !== "all" && getProductParentId(p) !== activeMainCat) {
      return false;
    }
    if (activeSubCat !== "all" && (p.subcategory?._id || p.subcategory) !== activeSubCat) {
      return false;
    }
    return true;
  });

  const filteredProducts = search.trim()
    ? typeScopedProducts.filter((p) => {
        const term = search.trim().toLowerCase();
        return (
          p.name?.toLowerCase().includes(term) ||
          p.brand?.toLowerCase().includes(term) ||
          p.sku?.toLowerCase().includes(term) ||
          p.subcategory?.name?.toLowerCase().includes(term)
        );
      })
    : typeScopedProducts;

  const activeMainSubs =
    activeMainCat === "all"
      ? []
      : subcategories.filter((s) => s.parent === activeMainCat);

  return (
    <div>
      <div className="admin-panel-header">
        <h2>{selectedProduct ? `Editing: ${selectedProduct.name}` : "Products Management"}</h2>
        <div className="inline-actions">
          {!selectedProduct && (
            <input
              type="text"
              className="admin-search-input"
              placeholder="Search name, brand, SKU, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
          <button
            type="button"
            className="btn-primary btn-sm"
            onClick={() => {
              setEditingId(null);
              setForm(INITIAL_FORM);
              setShowForm((s) => !s);
            }}
          >
            {showForm ? "← Back to Products" : "+ Add Product"}
          </button>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {showForm && (
        <div className={selectedProduct ? "admin-edit-split" : ""}>
          <form className="card-box" onSubmit={handleSubmit}>
            <h3>{editingId ? "Edit Product Details" : "New Product"}</h3>
          <div className="admin-form-grid">
            <div className="form-group">
              <label>Product Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Subcategory *</label>
              <select
                className="form-control"
                required
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              >
                <option value="">Select Subcategory</option>
                {subcategories.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Brand</label>
              <input
                type="text"
                className="form-control"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>SKU</label>
              <input
                type="text"
                className="form-control"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Unit</label>
              <select
                className="form-control"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                {["Piece", "Box", "Square Feet", "Square Meter", "Set", "Unit"].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Regular Price (BDT) *</label>
              <input
                type="number"
                className="form-control"
                required
                value={form.originalPrice}
                onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Discount %</label>
              <input
                type="number"
                className="form-control"
                min="0"
                max="100"
                value={form.discountPercentage}
                onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Stock Quantity *</label>
              <input
                type="number"
                className="form-control"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Dimensions</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 24x24 inch"
                value={form.dimensions}
                onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Material</label>
              <input
                type="text"
                className="form-control"
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Image URLs (comma-separated)</label>
            <input
              type="text"
              className="form-control"
              value={form.imagesText}
              onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              rows="2"
              className="form-control"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            ></textarea>
          </div>

          <div className="inline-actions">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              <span>Featured Product</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
              />
              <span>Storefront Best Seller</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.isTile}
                onChange={(e) => setForm({ ...form, isTile: e.target.checked })}
              />
              <span>Tile Product (Box Coverage Calculator)</span>
            </label>
          </div>

          {form.isTile && (
            <div className="admin-form-grid">
              <div className="form-group">
                <label>Coverage per Box (sq.ft)</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-control"
                  value={form.coveragePerBox}
                  onChange={(e) => setForm({ ...form, coveragePerBox: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Pieces per Box</label>
                <input
                  type="number"
                  className="form-control"
                  value={form.piecesPerBox}
                  onChange={(e) => setForm({ ...form, piecesPerBox: e.target.value })}
                />
              </div>
            </div>
          )}

            <button type="submit" className="btn-primary">
              {editingId ? "Update Product" : "Create Product"}
            </button>
          </form>

          {selectedProduct && (
            <aside className="product-compare-panel">
              <div className="compare-panel-header">
                <h3>Selected Product Preview</h3>
                <StatusBadge status={selectedProduct.isActive ? "active" : "inactive"} />
              </div>

              <div className="compare-preview-box">
                <div className="compare-card-media">
                  {previewImages[0] ? (
                    <img src={previewImages[0]} alt={form.name || selectedProduct.name} />
                  ) : (
                    <span>No Image</span>
                  )}
                </div>
                {previewImages.length > 1 && (
                  <div className="compare-thumbs-strip">
                    {previewImages.map((imgUrl, idx) => (
                      <div key={idx} className="compare-thumb-item">
                        <img src={imgUrl} alt={`${form.name || selectedProduct.name} ${idx + 1}`} />
                      </div>
                    ))}
                  </div>
                )}
                <div className="compare-preview-body">
                  <div className="product-card-meta">
                    {previewSubcatName}
                    {form.brand ? ` · ${form.brand}` : ""}
                  </div>
                  <h4>{form.name || selectedProduct.name}</h4>
                  <div className="compare-price-line">
                    <strong>{formatBDT(previewSellingPrice)}</strong>
                    {previewSellingPrice < previewOriginalPrice && (
                      <span className="old-price">{formatBDT(previewOriginalPrice)}</span>
                    )}
                    <span>/ {form.unit}</span>
                  </div>
                  <small>
                    Stock: <strong>{Number(form.stock) || 0}</strong> {form.unit}(s)
                    {form.dimensions ? ` · ${form.dimensions}` : ""}
                  </small>
                </div>
              </div>

              <h4 className="compare-diff-title">Current State → After Change</h4>
              <div className="compare-diff-list">
                {diffRows.map((row) => {
                  const isChanged = row.oldVal !== row.newVal;
                  return (
                    <div
                      key={row.label}
                      className={`compare-diff-item ${isChanged ? "changed" : ""}`}
                    >
                      <div className="compare-diff-label">
                        <span>{row.label}</span>
                        {isChanged && <span>Modified</span>}
                      </div>
                      <div className="compare-diff-values">
                        {isChanged ? (
                          <>
                            <span className="compare-old">{row.oldVal}</span>
                            <span>→</span>
                            <span className="compare-new">{row.newVal}</span>
                          </>
                        ) : (
                          <span className="compare-unchanged">{row.oldVal}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}

      {!selectedProduct && (
        <>
          <div className="type-cards-grid">
            {mainCategories.map((cat) => {
              const count = products.filter((p) => getProductParentId(p) === cat._id).length;
              return (
                <button
                  key={cat._id}
                  type="button"
                  className={`type-card ${activeMainCat === cat._id ? "active" : ""}`}
                  onClick={() => {
                    setActiveMainCat(cat._id);
                    setActiveSubCat("all");
                  }}
                >
                  <div className="type-card-top">
                    <span className="type-card-kicker">Category</span>
                    <span className="type-card-count">{count}</span>
                  </div>
                  <div className="type-card-name">{cat.name}</div>
                </button>
              );
            })}

            <button
              type="button"
              className={`type-card ${activeMainCat === "all" ? "active" : ""}`}
              onClick={() => {
                setActiveMainCat("all");
                setActiveSubCat("all");
              }}
            >
              <div className="type-card-top">
                <span className="type-card-kicker">Catalogue</span>
                <span className="type-card-count">{products.length}</span>
              </div>
              <div className="type-card-name">All Products</div>
            </button>
          </div>

          {activeMainSubs.length > 0 && (
            <div className="subcat-pills-bar">
              <button
                type="button"
                className={`subcat-pill ${activeSubCat === "all" ? "active" : ""}`}
                onClick={() => setActiveSubCat("all")}
              >
                All
              </button>
              {activeMainSubs.map((sub) => (
                <button
                  key={sub._id}
                  type="button"
                  className={`subcat-pill ${activeSubCat === sub._id ? "active" : ""}`}
                  onClick={() => setActiveSubCat(sub._id)}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}

          <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Subcategory</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Best Seller</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => (
              <tr key={p._id}>
                <td>
                  <strong>{p.name}</strong>
                  {p.brand && <div><small>{p.brand}</small></div>}
                </td>
                <td>{p.subcategory?.name || "-"}</td>
                <td>{formatBDT(p.discountPrice)} / {p.unit || "Piece"}</td>
                <td>{p.stock}</td>
                <td>
                  <button
                    type="button"
                    className={p.isBestSeller ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                    onClick={() => handleToggleBestSeller(p)}
                  >
                    {p.isBestSeller ? "★ Best Seller" : "Set Best Seller"}
                  </button>
                </td>
                <td><StatusBadge status={p.isActive ? "active" : "inactive"} /></td>
                <td className="inline-actions">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => handleEdit(p)}>
                    Edit
                  </button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => handleToggleStatus(p)}>
                    {p.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        </>
      )}
    </div>
  );
}
