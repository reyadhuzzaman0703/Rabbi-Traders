import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { serviceAPI } from "../services/api";
import { formatDate } from "../utils/format";
import "./ServicesPage.css";

const SERVICE_TYPES = [
  "Tile Installation",
  "Sanitaryware Fitting",
  "Faucet & Pipe Fitting",
  "Bathroom Renovation",
  "Repair & Maintenance",
];

export default function ServicesPage() {
  const { user, isAuthenticated } = useAuth();
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({
    serviceType: SERVICE_TYPES[0],
    fullName: user?.name || "",
    phone: user?.phone || "",
    addressLine: "",
    city: "Dhaka",
    description: "",
    preferredDate: "",
  });
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await serviceAPI.getMyRequests();
      setRequests(res.requests || []);
    } catch {
      setRequests([]);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });
    setSubmitting(true);
    try {
      const res = await serviceAPI.createRequest({
        serviceType: form.serviceType,
        address: {
          fullName: form.fullName,
          phone: form.phone,
          addressLine: form.addressLine,
          city: form.city,
        },
        description: form.description,
        preferredDate: form.preferredDate || undefined,
      });
      setStatusMsg({ type: "success", text: res.message });
      setForm({ ...form, addressLine: "", description: "", preferredDate: "" });
      await loadRequests();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message || "Failed to submit service request." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <p className="page-header-kicker">INSTALLATION &amp; LABOUR</p>
          <h1>Book Certified Tiles &amp; Sanitaryware Installers</h1>
        </div>

        <div className="services-layout">
          <div className="card-box">
            <h3>Request Installation Service</h3>
            {!isAuthenticated ? (
              <div>
                <p>Please sign in to submit and track installation requests.</p>
                <Link to="/login" className="btn-primary">
                  Sign In to Book
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                {statusMsg.text && (
                  <div className={`alert alert-${statusMsg.type}`}>{statusMsg.text}</div>
                )}

                <div className="form-group">
                  <label>Service Type *</label>
                  <select
                    className="form-control"
                    value={form.serviceType}
                    onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
                  >
                    {SERVICE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Contact Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Mobile Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Site Address *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={form.addressLine}
                    onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                  />
                </div>

                <div className="price-range-row">
                  <div className="form-group">
                    <label>City *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Preferred Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={form.preferredDate}
                      onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Work Description *</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    required
                    placeholder="Describe room size, fixtures to install, etc."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  ></textarea>
                </div>

                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Service Request"}
                </button>
              </form>
            )}
          </div>

          <div>
            <h3>My Service Requests</h3>
            {!isAuthenticated ? (
              <div className="card-box">Sign in to view your service history.</div>
            ) : requests.length === 0 ? (
              <div className="card-box">No installation requests submitted yet.</div>
            ) : (
              requests.map((req) => (
                <div key={req._id} className="service-request-card">
                  <div className="service-request-top">
                    <strong>
                      {req.requestNumber} · {req.serviceType}
                    </strong>
                    <StatusBadge status={req.status} />
                  </div>
                  <p>{req.description}</p>
                  <small>
                    Location: {req.address.addressLine}, {req.address.city} · Requested{" "}
                    {formatDate(req.createdAt)}
                  </small>
                  {req.assignedLabour && (
                    <div>
                      <small>
                        Assigned Installer: <strong>{req.assignedLabour.name}</strong> (
                        {req.assignedLabour.phone})
                      </small>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
