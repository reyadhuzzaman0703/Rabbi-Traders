import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../../components/StatusBadge";
import { inventoryAPI } from "../../services/api";
import { formatBDT, formatDateTime } from "../../utils/format";
import "./AdminPages.css";

const FILTER_TITLES = {
  all: "All Products Stock",
  inStock: "In-Stock Products",
  lowStock: "Low-Stock Products (Needs Restock)",
  outOfStock: "Out-of-Stock Products",
};

export default function AdminInventoryPage() {
  const [data, setData] = useState(null);
  const [logs, setLogs] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [lookupQuery, setLookupQuery] = useState("");
  const [stockEdit, setStockEdit] = useState({ productId: "", mode: "add", quantity: "", note: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const loadInventory = async () => {
    const [sumRes, logRes] = await Promise.all([
      inventoryAPI.getSummary(),
      inventoryAPI.getLogs({ limit: 20 }),
    ]);
    setData(sumRes);
    setLogs(logRes.logs || []);
  };

  useEffect(() => {
    loadInventory().catch(() => {});
  }, []);

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    if (!stockEdit.productId) {
      setMsg({
        type: "error",
        text: "এমন কোনো প্রোডাক্ট নেই। অনুগ্রহ করে আগে নতুন প্রোডাক্ট তৈরি করুন অথবা বিদ্যমান প্রোডাক্ট সিলেক্ট করুন।",
      });
      return;
    }
    try {
      const res = await inventoryAPI.updateStock(stockEdit.productId, {
        mode: stockEdit.mode,
        quantity: Number(stockEdit.quantity),
        note: stockEdit.note,
      });
      setMsg({ type: "success", text: res.message });
      setStockEdit({ productId: "", mode: "add", quantity: "", note: "" });
      setLookupQuery("");
      await loadInventory();
    } catch (err) {
      setMsg({ type: "error", text: err.message || "Stock update failed." });
    }
  };

  const summary = data?.summary || {};
  const products = data?.products || [];

  const lookupTerm = lookupQuery.trim().toLowerCase();
  const lookupMatches = lookupTerm
    ? products.filter(
        (p) =>
          p.name?.toLowerCase().includes(lookupTerm) ||
          p.sku?.toLowerCase().includes(lookupTerm)
      )
    : products;

  const handleLookupChange = (val) => {
    setLookupQuery(val);
    setMsg({ type: "", text: "" });
    const q = val.trim().toLowerCase();
    if (!q) {
      return;
    }
    const exactMatch = products.find(
      (p) => p.name?.toLowerCase() === q || p.sku?.toLowerCase() === q
    );
    const matches = products.filter(
      (p) => p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q)
    );
    if (exactMatch) {
      setStockEdit((prev) => ({ ...prev, productId: exactMatch._id }));
    } else if (matches.length === 1) {
      setStockEdit((prev) => ({ ...prev, productId: matches[0]._id }));
    } else {
      setStockEdit((prev) => ({ ...prev, productId: "" }));
    }
  };

  const selectedProductObj = products.find((p) => p._id === stockEdit.productId) || null;
  const noProductFound = lookupTerm !== "" && lookupMatches.length === 0;

  const baseFilteredProducts =
    activeFilter === "inStock"
      ? products.filter((p) => p.stock > 0)
      : activeFilter === "lowStock"
        ? data?.lowStockProducts || []
        : activeFilter === "outOfStock"
          ? data?.outOfStockProducts || []
          : products;

  const term = search.trim().toLowerCase();
  const filteredProducts = term
    ? baseFilteredProducts.filter(
        (p) =>
          p.name?.toLowerCase().includes(term) ||
          p.sku?.toLowerCase().includes(term) ||
          p.brand?.toLowerCase().includes(term)
      )
    : baseFilteredProducts;

  const filteredLogs = term
    ? logs.filter(
        (l) =>
          l.product?.name?.toLowerCase().includes(term) ||
          l.note?.toLowerCase().includes(term) ||
          l.changeType?.toLowerCase().includes(term)
      )
    : logs;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Inventory Management</h2>
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search product, SKU, brand, log..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="stats-grid">
        <button
          type="button"
          className={`stat-card stat-card-clickable ${activeFilter === "all" ? "stat-card-active" : ""}`}
          onClick={() => setActiveFilter("all")}
        >
          <div className="stat-card-label">Total Products</div>
          <div className="stat-card-value">{summary.totalProducts || 0}</div>
          <div className="stat-card-sub">Click to view all</div>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-clickable ${activeFilter === "inStock" ? "stat-card-active" : ""}`}
          onClick={() => setActiveFilter("inStock")}
        >
          <div className="stat-card-label">In Stock</div>
          <div className="stat-card-value">{summary.inStockCount || 0}</div>
          <div className="stat-card-sub">Click to view available</div>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-clickable ${activeFilter === "lowStock" ? "stat-card-active" : ""}`}
          onClick={() => setActiveFilter("lowStock")}
        >
          <div className="stat-card-label">Low Stock</div>
          <div className="stat-card-value">{summary.lowStockCount || 0}</div>
          <div className="stat-card-sub">Click to view alerts</div>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-clickable ${activeFilter === "outOfStock" ? "stat-card-active" : ""}`}
          onClick={() => setActiveFilter("outOfStock")}
        >
          <div className="stat-card-label">Out of Stock</div>
          <div className="stat-card-value">{summary.outOfStockCount || 0}</div>
          <div className="stat-card-sub">Click to view empty</div>
        </button>
      </div>

      {/* Filtered Stock Details Table */}
      <div className="card-box">
        <div className="admin-panel-header">
          <h3>
            {FILTER_TITLES[activeFilter]} ({filteredProducts.length})
          </h3>
        </div>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Current Stock</th>
                <th>Alert Threshold</th>
                <th>Price</th>
                <th>Status</th>
                <th>Quick Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.brand && <div><small>{p.brand}</small></div>}
                  </td>
                  <td>{p.sku || "-"}</td>
                  <td>
                    <strong>{p.stock}</strong> {p.unit || "Piece"}
                  </td>
                  <td>{p.lowStockThreshold ?? 5}</td>
                  <td>{formatBDT(p.discountPrice)}</td>
                  <td><StatusBadge status={p.isActive ? "active" : "inactive"} /></td>
                  <td>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        setStockEdit({
                          productId: p._id,
                          mode: "add",
                          quantity: "",
                          note: "Restock",
                        })
                      }
                    >
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="7">No products in this category.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <form className="card-box" onSubmit={handleAdjustStock}>
        <h3>Update Product Stock</h3>

        <div className="form-group">
          <label>Check Product by Name or SKU (Auto-matches existing product)</label>
          <input
            type="text"
            className="form-control"
            placeholder="Type product name or SKU to check & auto-select..."
            value={lookupQuery}
            onChange={(e) => handleLookupChange(e.target.value)}
          />
        </div>

        {noProductFound && (
          <div className="alert alert-error">
            <strong>Warning:</strong> &quot;{lookupQuery}&quot; নামে বা SKU-তে কোনো প্রোডাক্ট ডাটাবেজে নেই। স্টক অ্যাডজাস্ট করতে হলে আগে নতুন প্রোডাক্ট তৈরি করুন।{" "}
            <Link to="/admin/products" className="btn-primary btn-sm">
              + Create New Product
            </Link>
          </div>
        )}

        {selectedProductObj && (
          <div className="alert alert-success">
            Existing product selected: <strong>{selectedProductObj.name}</strong> (Current Stock:{" "}
            <strong>{selectedProductObj.stock}</strong> {selectedProductObj.unit || "Piece"}) — stock will update on this same product.
          </div>
        )}

        <div className="admin-form-grid">
          <div className="form-group">
            <label>Product *</label>
            <select
              className="form-control"
              required
              value={stockEdit.productId}
              onChange={(e) => setStockEdit({ ...stockEdit, productId: e.target.value })}
            >
              <option value="">Select Product</option>
              {lookupMatches.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (Current: {p.stock})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Mode</label>
            <select
              className="form-control"
              value={stockEdit.mode}
              onChange={(e) => setStockEdit({ ...stockEdit, mode: e.target.value })}
            >
              <option value="add">Add / Subtract Stock</option>
              <option value="set">Set Exact Stock</option>
            </select>
          </div>
          <div className="form-group">
            <label>Quantity *</label>
            <input
              type="number"
              className="form-control"
              required
              value={stockEdit.quantity}
              onChange={(e) => setStockEdit({ ...stockEdit, quantity: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Note</label>
            <input
              type="text"
              className="form-control"
              placeholder="Restock / Audit"
              value={stockEdit.note}
              onChange={(e) => setStockEdit({ ...stockEdit, note: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" className="btn-primary btn-sm">Update Stock</button>
      </form>

      <div className="card-box">
        <h3>Recent Stock Changes</h3>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Type</th>
                <th>Change</th>
                <th>Stock</th>
                <th>Note</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((l) => (
                <tr key={l._id}>
                  <td>{l.product?.name || "-"}</td>
                  <td><StatusBadge status={l.changeType} /></td>
                  <td>{l.quantityChange > 0 ? `+${l.quantityChange}` : l.quantityChange}</td>
                  <td>{l.previousStock} → {l.newStock}</td>
                  <td>{l.note}</td>
                  <td>{formatDateTime(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
