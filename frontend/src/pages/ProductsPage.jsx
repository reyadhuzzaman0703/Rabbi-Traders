import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { categoryAPI, productAPI } from "../services/api";
import "./ProductsPage.css";

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const subcategory = searchParams.get("subcategory") || "";
  const brand = searchParams.get("brand") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const inStock = searchParams.get("inStock") || "";
  const featured = searchParams.get("featured") || "";
  const bestSeller = searchParams.get("bestSeller") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Number(searchParams.get("page")) || 1;

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          categoryAPI.getAll({ tree: "true" }),
          productAPI.getBrands(),
        ]);
        setCategories(catRes.categories || []);
        setBrands(brandRes.brands || []);
      } catch {
        // Ignore meta errors
      }
    };
    loadMeta();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const res = await productAPI.getAll({
          q,
          category,
          subcategory,
          brand,
          minPrice,
          maxPrice,
          inStock,
          featured,
          bestSeller,
          sort,
          page,
          limit: 50,
        });
        setProducts(res.products || []);
        setPagination({
          total: res.total || 0,
          page: res.page || 1,
          pages: res.pages || 1,
        });
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [q, category, subcategory, brand, minPrice, maxPrice, inStock, featured, bestSeller, sort, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    if (key === "category") next.delete("subcategory");
    setSearchParams(next);
  };

  const clearFilters = () => setSearchParams({});

  const selectedMainCat = categories.find((c) => c._id === category);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <p className="page-header-kicker">CATALOGUE</p>
          <h1>Tiles, Sanitaryware &amp; Fittings</h1>
        </div>

        <div className="catalog-layout">
          <aside className="catalog-sidebar">
            <h3>Filters</h3>

            <div className="form-group">
              <label>Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Product name, SKU, brand..."
                value={q}
                onChange={(e) => updateFilter("q", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => updateFilter("category", e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedMainCat?.subcategories?.length > 0 && (
              <div className="form-group">
                <label>Subcategory</label>
                <select
                  className="form-control"
                  value={subcategory}
                  onChange={(e) => updateFilter("subcategory", e.target.value)}
                >
                  <option value="">All Subcategories</option>
                  {selectedMainCat.subcategories.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Brand</label>
              <select
                className="form-control"
                value={brand}
                onChange={(e) => updateFilter("brand", e.target.value)}
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Price Range (BDT)</label>
              <div className="price-range-row">
                <input
                  type="number"
                  className="form-control"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => updateFilter("minPrice", e.target.value)}
                />
                <input
                  type="number"
                  className="form-control"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => updateFilter("maxPrice", e.target.value)}
                />
              </div>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={inStock === "true"}
                onChange={(e) => updateFilter("inStock", e.target.checked ? "true" : "")}
              />
              <span>In Stock Only</span>
            </label>

            <button type="button" className="btn-secondary btn-sm" onClick={clearFilters}>
              Reset Filters
            </button>
          </aside>

          <div>
            <div className="catalog-toolbar">
              <span className="catalog-count">
                Showing {products.length} of {pagination.total} products
              </span>

              <div className="catalog-sort">
                <label htmlFor="sortSelect">Sort:</label>
                <select
                  id="sortSelect"
                  className="form-control"
                  value={sort}
                  onChange={(e) => updateFilter("sort", e.target.value)}
                >
                  <option value="newest">Newest</option>
                  <option value="bestselling">Best Selling</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name">Name (A–Z)</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="page-loader">
                <div className="spinner"></div>
                <p>Loading products...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="empty-state">
                <h3>No products matched your filters</h3>
                <p>Try clearing some filters or searching with different keywords.</p>
              </div>
            ) : (
              <div className="catalog-grid">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}

            {pagination.pages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter("page", String(pagination.page - 1))}
                >
                  Previous
                </button>
                <span>
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => updateFilter("page", String(pagination.page + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
