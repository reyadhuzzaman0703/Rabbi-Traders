import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { orderAPI, userAPI } from "../services/api";
import { formatBDT, formatDate, PAYMENT_METHOD_LABELS } from "../utils/format";
import "./ProfilePage.css";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });
  const [pwdMsg, setPwdMsg] = useState({ type: "", text: "" });
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    orderAPI
      .getMyOrders({ limit: 20 })
      .then((res) => setOrders(res.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: "", text: "" });
    try {
      const res = await userAPI.updateProfile(profileForm);
      await refreshUser();
      setProfileMsg({ type: "success", text: res.message });
    } catch (err) {
      setProfileMsg({ type: "error", text: err.message || "Update failed." });
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: "", text: "" });
    try {
      const res = await userAPI.changePassword(pwdForm);
      setPwdMsg({ type: "success", text: res.message });
      setPwdForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setPwdMsg({ type: "error", text: err.message || "Password change failed." });
    }
  };

  const totalSpent = orders
    .filter((o) => o.orderStatus !== "Cancelled")
    .reduce((sum, o) => sum + (o.total || 0), 0);
  const deliveredCount = orders.filter((o) => o.orderStatus === "Delivered").length;

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <p className="page-header-kicker">ACCOUNT SETTINGS</p>
          <h1>My Profile</h1>
        </div>

        <div className="profile-stats-row">
          <div className="profile-stat-card">
            <div className="profile-stat-label">Total Orders</div>
            <div className="profile-stat-value">{orders.length}</div>
          </div>
          <div className="profile-stat-card">
            <div className="profile-stat-label">Delivered</div>
            <div className="profile-stat-value">{deliveredCount}</div>
          </div>
          <div className="profile-stat-card">
            <div className="profile-stat-label">Total Purchased</div>
            <div className="profile-stat-value">{formatBDT(totalSpent)}</div>
          </div>
        </div>

        <div className="services-layout">
          <form className="card-box" onSubmit={handleProfileSave}>
            <h3>Personal Details</h3>
            {profileMsg.text && (
              <div className={`alert alert-${profileMsg.type}`}>{profileMsg.text}</div>
            )}
            <div className="form-group">
              <label>Mobile Number</label>
              <input type="text" className="form-control" value={user?.phone || ""} disabled />
            </div>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                className="form-control"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary">
              Save Changes
            </button>
          </form>

          <form className="card-box" onSubmit={handlePasswordChange}>
            <h3>Change Password</h3>
            {pwdMsg.text && (
              <div className={`alert alert-${pwdMsg.type}`}>{pwdMsg.text}</div>
            )}
            <div className="form-group">
              <label>Current Password</label>
              <input
                type="password"
                className="form-control"
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>New Password (min 6 chars)</label>
              <input
                type="password"
                className="form-control"
                minLength={6}
                required
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-secondary">
              Update Password
            </button>
          </form>
        </div>

        <div className="profile-history-section">
          <div className="profile-history-header">
            <div>
              <p className="page-header-kicker">PURCHASE RECORDS</p>
              <h2>Previous Buying History</h2>
            </div>
            <Link to="/orders" className="btn-secondary btn-sm">
              View All Orders
            </Link>
          </div>

          {ordersLoading ? (
            <div className="card-box">Loading buying history...</div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <h3>No previous purchases yet</h3>
              <p>Once you place an order, your items, payment status, and invoices will appear here.</p>
              <Link to="/products" className="btn-primary btn-sm">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Date</th>
                    <th>Purchased Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                      </td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>
                        <div className="history-items-list">
                          {(order.items || []).map((item, idx) => (
                            <span key={idx}>
                              {item.name}{" "}
                              <span className="history-item-meta">
                                × {item.quantity} {item.unit || "Piece"}
                              </span>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td><strong>{formatBDT(order.total)}</strong></td>
                      <td>
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}{" "}
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td>
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td>
                        <Link to={`/orders/${order._id}`} className="btn-secondary btn-sm">
                          Track / Invoice
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
