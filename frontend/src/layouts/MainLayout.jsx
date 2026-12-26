import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import "./MainLayout.css";

export default function MainLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="layout-wrapper">
      <div className="announcement-bar no-print">
        Premium Tiles &amp; Sanitaryware · Nationwide Delivery · Certified Installation · bKash / Nagad / COD
      </div>
      <header className="site-header">
        <div className="container site-header-inner">
          <Link to="/" className="site-logo">
            Rabbi <span>Traders</span>
          </Link>

          <nav className="site-nav">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/products">Products</NavLink>
            <NavLink to="/services">Installation</NavLink>
            {isAuthenticated && <NavLink to="/orders">My Orders</NavLink>}
          </nav>

          <form className="header-search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search tiles, basins, faucets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit">Go</button>
          </form>

          <div className="site-header-actions">
            <Link to="/cart" className="cart-link">
              Cart <span className="cart-badge">{cart?.totalItems || 0}</span>
            </Link>

            <div className="user-menu-links">
              {isAuthenticated ? (
                <>
                  {user?.role === "admin" && (
                    <Link to="/admin" className="btn-secondary btn-sm">
                      Admin
                    </Link>
                  )}
                  {user?.role === "labour" && (
                    <Link to="/labour" className="btn-secondary btn-sm">
                      Installer Portal
                    </Link>
                  )}
                  <Link to="/profile" className="btn-secondary btn-sm">
                    {user?.name?.split(" ")[0] || "Account"}
                  </Link>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary btn-sm">
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary btn-sm">
                    Register
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              Menu
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? "open" : ""}`}>
          <form onSubmit={handleSearch} className="form-group">
            <input
              type="text"
              className="form-control"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>
          <Link to="/" onClick={() => setMobileOpen(false)}>Home</Link>
          <Link to="/products" onClick={() => setMobileOpen(false)}>Products</Link>
          <Link to="/services" onClick={() => setMobileOpen(false)}>Installation Services</Link>
          {isAuthenticated ? (
            <>
              <Link to="/orders" onClick={() => setMobileOpen(false)}>My Orders</Link>
              <Link to="/profile" onClick={() => setMobileOpen(false)}>Profile</Link>
              {user?.role === "admin" && (
                <Link to="/admin" onClick={() => setMobileOpen(false)}>Admin Dashboard</Link>
              )}
              {user?.role === "labour" && (
                <Link to="/labour" onClick={() => setMobileOpen(false)}>Installer Portal</Link>
              )}
              <button type="button" className="btn-primary btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/register" onClick={() => setMobileOpen(false)}>Register</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <h3>Rabbi Traders</h3>
              <p>
                Your trusted destination in Bangladesh for premium floor & wall
                tiles, luxury sanitaryware, faucets, basins, and certified
                installation services.
              </p>
            </div>

            <div className="footer-col">
              <h4>Shop</h4>
              <ul>
                <li><Link to="/products">All Products</Link></li>
                <li><Link to="/products?featured=true">Featured Collection</Link></li>
                <li><Link to="/services">Installation Services</Link></li>
                <li><Link to="/cart">Shopping Cart</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Account</h4>
              <ul>
                <li><Link to="/login">Customer Login</Link></li>
                <li><Link to="/register">Create Account</Link></li>
                <li><Link to="/orders">Track Order</Link></li>
                <li><Link to="/profile">My Profile</Link></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Contact</h4>
              <ul>
                <li>Bangladesh Showroom & Warehouse</li>
                <li>Phone: +880 1700-000000</li>
                <li>Email: support@rabbitraders.com.bd</li>
                <li>Payments: Cash on Delivery, bKash, Nagad, Bank</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Rabbi Traders. All rights reserved.</span>
            <span>Premium Tiles & Sanitaryware · Bangladesh</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
