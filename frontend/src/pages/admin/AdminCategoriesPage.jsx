import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { categoryAPI, productAPI } from "../../services/api";
import { formatBDT, formatDateTime } from "../../utils/format";
import "./AdminPages.css";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", slug: "", parent: "", description: "", sortOrder: 0 });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [selectedCat, setSelectedCat] = useState(null);
  const [catProducts, setCatProducts] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [search, setSearch] = useState("");

  const loadCategories = async () => {
    const res = await categoryAPI.getAll({ includeInactive: "true" });
    setCategories(res.categories || []);
  };

  useEffect(() => {
    loadCategories().catch(() => {});
  }, []);

  const mainCategories = categories.filter((c) => !c.parent);
  const categoryNameMap = new Map(categories.map((c) => [c._id, c.name]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      await categoryAPI.create({
        name: form.name,
        slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-"),
        parent: form.parent || null,
        description: form.description,
        sortOrder: Number(form.sortOrder) || 0,
      });
      setForm({ name: "", slug: "", parent: "", description: "", sortOrder: 0 });
      setMsg({ type: "success", text: "Category created." });
      await loadCategories();
    } catch (err) {
      setMsg({ type: "error", text: err.message || "Failed to create category." });
    }
  };

  const toggleStatus = async (cat) => {
    await categoryAPI.toggleStatus(cat._id, !cat.isActive);
    await loadCategories();
    if (selectedCat?._id === cat._id) {
      setSelectedCat({ ...cat, isActive: !cat.isActive });
    }
  };

  const handleViewDetails = async (cat) => {
    setSelectedCat(cat);
    setDetailsLoading(true);
    try {
      const query = cat.parent
        ? { subcategory: cat._id, includeInactive: "true", limit: 50 }
        : { category: cat._id, includeInactive: "true", limit: 50 };
      const res = await productAPI.getAll(query);
      setCatProducts(res.products || []);
    } catch {
      setCatProducts([]);
    } finally {
      setDetailsLoading(false);
    }
  };

  const childSubcategories = selectedCat
    ? categories.filter((c) => c.parent === selectedCat._id)
    : [];

  const filteredCategories = search.trim()
    ? categories.filter((c) => {
        const term = search.trim().toLowerCase();
        return (
          c.name?.toLowerCase().includes(term) ||
          c.slug?.toLowerCase().includes(term) ||
          (c.parent ? "subcategory" : "main category").includes(term)
        );
      })
    : categories;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Categories &amp; Subcategories</h2>
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search category, slug, type..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {selectedCat && (
        <div className="cat-details-panel">
          <div className="compare-panel-header">
            <div>
              <p className="page-header-kicker">CATEGORY DETAILS &amp; PRODUCTS</p>
              <h3>{selectedCat.name}</h3>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setSelectedCat(null)}
            >
              Close Details
            </button>
          </div>

          <div className="cat-meta-grid">
            <div className="cat-meta-item">
              <small>Slug</small>
              <strong>{selectedCat.slug}</strong>
            </div>
            <div className="cat-meta-item">
              <small>Type</small>
              <strong>
                {selectedCat.parent
                  ? `Subcategory of ${categoryNameMap.get(selectedCat.parent) || "Main"}`
                  : "Main Category"}
              </strong>
            </div>
            <div className="cat-meta-item">
              <small>Sort Order</small>
              <strong>{selectedCat.sortOrder ?? 0}</strong>
            </div>
            <div className="cat-meta-item">
              <small>Status</small>
              <StatusBadge status={selectedCat.isActive ? "active" : "inactive"} />
            </div>
            <div className="cat-meta-item">
              <small>Created</small>
              <strong>{formatDateTime(selectedCat.createdAt)}</strong>
            </div>
            <div className="cat-meta-item">
              <small>Description</small>
              <strong>{selectedCat.description || "No description"}</strong>
            </div>
          </div>

          {!selectedCat.parent && (
            <div className="form-group">
              <strong>Subcategories ({childSubcategories.length}): </strong>
              {childSubcategories.length > 0
                ? childSubcategories.map((s) => s.name).join(", ")
                : "None"}
            </div>
          )}

          <h4>Existing Products in {selectedCat.name} ({catProducts.length})</h4>

          {detailsLoading ? (
            <p>Loading products...</p>
          ) : catProducts.length === 0 ? (
            <p>No products found in this category.</p>
          ) : (
            <div className="cat-products-list">
              {catProducts.map((p) => (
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
                    </div>
                    {p.description && <p>{p.description}</p>}
                    <div className="cat-product-specs">
                      <span>SKU: <strong>{p.sku || "-"}</strong></span>
                      <span>Brand: <strong>{p.brand || "-"}</strong></span>
                      <span>Subcategory: <strong>{p.subcategory?.name || "-"}</strong></span>
                      <span>Regular Price: <strong>{formatBDT(p.originalPrice)}</strong></span>
                      <span>Discount: <strong>{p.discountPercentage || 0}%</strong></span>
                      <span>Selling Price: <strong>{formatBDT(p.discountPrice)} / {p.unit || "Piece"}</strong></span>
                      <span>Stock: <strong>{p.stock}</strong></span>
                      <span>Sold: <strong>{p.soldCount || 0}</strong></span>
                      {p.dimensions && <span>Dimensions: <strong>{p.dimensions}</strong></span>}
                      {p.material && <span>Material: <strong>{p.material}</strong></span>}
                      {p.color && <span>Color: <strong>{p.color}</strong></span>}
                      {p.warranty && <span>Warranty: <strong>{p.warranty}</strong></span>}
                      {p.tileSpecs?.isTile && p.tileSpecs?.coveragePerBox && (
                        <span>
                          Tile Box Coverage: <strong>{p.tileSpecs.coveragePerBox} sq.ft</strong> ({p.tileSpecs.piecesPerBox || "-"} pcs/box)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <form className="card-box" onSubmit={handleSubmit}>
        <h3>Add Category or Subcategory</h3>
        <div className="admin-form-grid">
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Slug *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. bathroom-faucets"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Parent Category (Blank = Main)</label>
            <select
              className="form-control"
              value={form.parent}
              onChange={(e) => setForm({ ...form, parent: e.target.value })}
            >
              <option value="">None (Main Category)</option>
              {mainCategories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Sort Order</label>
            <input
              type="number"
              className="form-control"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" className="btn-primary btn-sm">Create</button>
      </form>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Type</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredCategories.map((cat) => (
              <tr key={cat._id}>
                <td><strong>{cat.name}</strong></td>
                <td>{cat.slug}</td>
                <td>{cat.parent ? "Subcategory" : "Main Category"}</td>
                <td><StatusBadge status={cat.isActive ? "active" : "inactive"} /></td>
                <td className="inline-actions">
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => handleViewDetails(cat)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => toggleStatus(cat)}
                  >
                    {cat.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
