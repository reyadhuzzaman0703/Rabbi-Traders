import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { adminAPI, categoryAPI, productAPI } from "../services/api";
import "./HomePage.css";

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [brands, setBrands] = useState([]);
  const [enquiry, setEnquiry] = useState({ name: "", phone: "", email: "", subject: "", message: "" });
  const [enquiryStatus, setEnquiryStatus] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [catRes, featRes, curatedBestRes, brandRes] = await Promise.all([
          categoryAPI.getAll({ parent: "null" }),
          productAPI.getAll({ featured: "true", limit: 4 }),
          productAPI.getAll({ bestSeller: "true", limit: 4 }),
          productAPI.getBrands(),
        ]);
        setCategories(catRes.categories || []);
        setFeaturedProducts(featRes.products || []);
        const curated = curatedBestRes.products || [];
        if (curated.length > 0) {
          setBestSellers(curated);
        } else {
          const fallbackBest = await productAPI.getAll({ sort: "bestselling", limit: 4 });
          setBestSellers(fallbackBest.products || []);
        }
        setBrands(brandRes.brands || []);
      } catch {
        // Gracefully handle empty initial DB
      }
    };
    loadHomeData();
  }, []);

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setEnquiryStatus({ type: "", text: "" });
    try {
      const res = await adminAPI.submitEnquiry(enquiry);
      setEnquiryStatus({ type: "success", text: res.message });
      setEnquiry({ name: "", phone: "", email: "", subject: "", message: "" });
    } catch (err) {
      setEnquiryStatus({ type: "error", text: err.message || "Failed to send enquiry." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero-banner">
        <video className="hero-video" autoPlay muted loop playsInline>
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>
        <div className="hero-overlay"></div>
        <div className="container hero-inner">
          <p className="hero-kicker">RABBI TRADERS · ARCHITECTURAL SHOWROOM</p>
          <h1>
            Elevate Your
            <br />
            <span>Living Space</span>
          </h1>
          <p className="hero-desc">
            Premium floor &amp; wall tiles, luxury sanitaryware, faucets, basins,
            and certified installation services crafted for modern Bangladeshi homes.
          </p>
          <div className="hero-cta-row">
            <Link to="/products" className="hero-btn-light">
              Explore Collection
            </Link>
            <Link to="/services" className="hero-btn-outline">
              Book Installation
            </Link>
          </div>
        </div>
      </section>

      <div className="hero-stats-bar">
        <div className="container hero-stats-grid">
          <div className="hero-stat-item">
            <strong>100%</strong>
            <span>Authentic Brands</span>
          </div>
          <div className="hero-stat-item">
            <strong>64 Districts</strong>
            <span>Safe Delivery</span>
          </div>
          <div className="hero-stat-item">
            <strong>Certified</strong>
            <span>Tile &amp; Bath Installers</span>
          </div>
          <div className="hero-stat-item">
            <strong>bKash / Nagad</strong>
            <span>Verified Payments</span>
          </div>
        </div>
      </div>

      {/* Featured Categories */}
      <section className="home-section home-section-white">
        <div className="container">
          <div className="section-top">
            <div>
              <p className="section-kicker">EXPLORE OUR COLLECTION</p>
              <h2 className="section-title">Designed for Better Living</h2>
            </div>
            <Link to="/products" className="btn-secondary btn-sm">
              View All Categories
            </Link>
          </div>

          <div className="category-cards-grid">
            {categories.length > 0 ? (
              categories.map((cat, idx) => (
                <Link
                  key={cat._id}
                  to={`/products?category=${cat._id}`}
                  className="home-category-card"
                >
                  <span className="home-category-index">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3>{cat.name}</h3>
                  <p>
                    {cat.description || `Explore our curated ${cat.name.toLowerCase()} collection.`}
                  </p>
                </Link>
              ))
            ) : (
              <>
                <Link to="/products" className="home-category-card">
                  <span className="home-category-index">01</span>
                  <h3>Floor &amp; Wall Tiles</h3>
                  <p>Durable porcelain and ceramic tiles for contemporary interiors.</p>
                </Link>
                <Link to="/products" className="home-category-card">
                  <span className="home-category-index">02</span>
                  <h3>Sanitaryware</h3>
                  <p>Luxury commodes, wash basins, and modern bathroom fixtures.</p>
                </Link>
                <Link to="/products" className="home-category-card">
                  <span className="home-category-index">03</span>
                  <h3>Faucets &amp; Kitchen</h3>
                  <p>Precision brass mixers, showers, and stainless kitchen sinks.</p>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="home-section home-section-stone">
        <div className="container">
          <div className="section-top">
            <div>
              <p className="section-kicker">CURATED SELECTION</p>
              <h2 className="section-title">Featured Collection</h2>
            </div>
            <Link to="/products" className="btn-primary btn-sm">
              Browse Full Catalogue
            </Link>
          </div>

          <div className="products-grid-4">
            {(featuredProducts.length > 0 ? featuredProducts : bestSellers).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Best Selling Products */}
      {bestSellers.length > 0 && (
        <section className="home-section home-section-white">
          <div className="container">
            <div className="section-top">
              <div>
                <p className="section-kicker">MOST POPULAR</p>
                <h2 className="section-title">Best-Selling Favorites</h2>
              </div>
              <Link to="/products?bestSeller=true" className="btn-secondary btn-sm">
                View All Best Sellers
              </Link>
            </div>

            <div className="products-grid-4">
              {bestSellers.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promotional / Installation Banner */}
      <section className="promo-strip">
        <div className="container promo-strip-inner">
          <div>
            <h2>Need Professional Tile or Sanitaryware Installation?</h2>
            <p>
              Book verified plumbers and tile masons directly through Rabbi Traders
              with transparent scheduling and quality assurance.
            </p>
          </div>
          <Link to="/services" className="hero-btn-light">
            Request Installer
          </Link>
        </div>
      </section>

      {/* Why Choose Rabbi Traders */}
      <section className="home-section home-section-white">
        <div className="container">
          <div className="section-top">
            <div>
              <p className="section-kicker">WHY CHOOSE US</p>
              <h2 className="section-title">Built on Trust &amp; Craftsmanship</h2>
            </div>
          </div>
          <div className="features-grid">
            <div className="feature-box">
              <span className="feature-index">01</span>
              <h3>100% Authentic Products</h3>
              <p>Direct sourcing from leading local and international sanitaryware &amp; tile brands.</p>
            </div>
            <div className="feature-box">
              <span className="feature-index">02</span>
              <h3>Nationwide Delivery</h3>
              <p>Safe, damage-insured delivery across Dhaka, Jashore, and all districts of Bangladesh.</p>
            </div>
            <div className="feature-box">
              <span className="feature-index">03</span>
              <h3>Flexible BD Payments</h3>
              <p>Pay via Cash on Delivery, bKash, Nagad, or Bank Transfer with verified receipts.</p>
            </div>
            <div className="feature-box">
              <span className="feature-index">04</span>
              <h3>Expert Installation</h3>
              <p>Dedicated skilled technicians for tile laying, commode fitting, and bathroom upgrades.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Partners */}
      {brands.length > 0 && (
        <section className="home-section home-section-stone">
          <div className="container">
            <div className="section-top">
              <div>
                <p className="section-kicker">OUR BRANDS</p>
                <h2 className="section-title">Trusted Partner Brands</h2>
              </div>
            </div>
            <div className="brands-row">
              {brands.map((brand) => (
                <Link
                  key={brand}
                  to={`/products?brand=${encodeURIComponent(brand)}`}
                  className="brand-pill"
                >
                  {brand}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      <section className="home-section home-section-white">
        <div className="container">
          <div className="section-top">
            <div>
              <p className="section-kicker">CLIENT STORIES</p>
              <h2 className="section-title">What Our Customers Say</h2>
            </div>
          </div>
          <div className="testimonials-grid">
            <div className="testimonial-card">
              <p>
                “Ordered 45 boxes of 24x24 floor tiles and two commodes. Everything
                arrived on time without a single cracked piece.”
              </p>
              <span className="testimonial-author">— Mahmudul Hasan, Dhaka</span>
            </div>
            <div className="testimonial-card">
              <p>
                “The tile calculator made estimating boxes effortless, and their
                installer finished our bathroom fitting in one day.”
              </p>
              <span className="testimonial-author">— Farhana Rahman, Jashore</span>
            </div>
            <div className="testimonial-card">
              <p>
                “Transparent pricing, quick bKash payment verification, and proper
                printed invoices for our construction project.”
              </p>
              <span className="testimonial-author">— Tariqul Islam, Khulna</span>
            </div>
          </div>
        </div>
      </section>

      {/* Contact / Enquiry Section */}
      <section className="home-section home-section-stone" id="contact">
        <div className="container contact-grid">
          <div>
            <p className="section-kicker">GET IN TOUCH</p>
            <h2 className="section-title">Request a Quote or Consultation</h2>
            <p>
              Planning a home renovation or commercial project? Send us your
              requirements and our team will contact you promptly.
            </p>
          </div>

          <form className="card-box" onSubmit={handleEnquirySubmit}>
            {enquiryStatus.text && (
              <div className={`alert alert-${enquiryStatus.type === "success" ? "success" : "error"}`}>
                {enquiryStatus.text}
              </div>
            )}
            <div className="form-group">
              <label>Your Name *</label>
              <input
                type="text"
                className="form-control"
                required
                value={enquiry.name}
                onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Mobile Number *</label>
              <input
                type="text"
                className="form-control"
                placeholder="01XXXXXXXXX"
                required
                value={enquiry.phone}
                onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Subject</label>
              <input
                type="text"
                className="form-control"
                placeholder="Bulk tile quote / Product enquiry"
                value={enquiry.subject}
                onChange={(e) => setEnquiry({ ...enquiry, subject: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Message *</label>
              <textarea
                rows="3"
                className="form-control"
                required
                value={enquiry.message}
                onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
              ></textarea>
            </div>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Sending..." : "Send Enquiry"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
