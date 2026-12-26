import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { serviceAPI } from "../../services/api";
import { formatDate } from "../..//utils/format";
import "./AdminPages.css";

export default function AdminServicesPage() {
  const [requests, setRequests] = useState([]);
  const [labours, setLabours] = useState([]);
  const [selectedLabour, setSelectedLabour] = useState({});
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const loadData = async () => {
    const [reqRes, labRes] = await Promise.all([
      serviceAPI.getAllRequests(),
      serviceAPI.getAllLabours(),
    ]);
    setRequests(reqRes.requests || []);
    setLabours(labRes.labours || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleAssign = async (requestId) => {
    const labourId = selectedLabour[requestId];
    if (!labourId) return alert("Please select a labour/installer first.");
    try {
      const res = await serviceAPI.assignLabour(requestId, { labourId });
      setMsg(res.message);
      await loadData();
    } catch (err) {
      setMsg(err.message || "Assignment failed.");
    }
  };

  const filteredRequests = search.trim()
    ? requests.filter((r) => {
        const term = search.trim().toLowerCase();
        return (
          r.requestNumber?.toLowerCase().includes(term) ||
          r.address?.fullName?.toLowerCase().includes(term) ||
          r.address?.phone?.toLowerCase().includes(term) ||
          r.address?.city?.toLowerCase().includes(term) ||
          r.serviceType?.toLowerCase().includes(term) ||
          r.assignedLabour?.name?.toLowerCase().includes(term)
        );
      })
    : requests;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Installation Service Requests</h2>
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search request #, customer, service, city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Request #</th>
              <th>Customer</th>
              <th>Service Type</th>
              <th>Location</th>
              <th>Status</th>
              <th>Assigned Labour</th>
              <th>Assign</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((r) => (
              <tr key={r._id}>
                <td>
                  <strong>{r.requestNumber}</strong>
                  <div><small>{formatDate(r.createdAt)}</small></div>
                </td>
                <td>{r.address?.fullName} ({r.address?.phone})</td>
                <td>{r.serviceType}</td>
                <td>{r.address?.addressLine}, {r.address?.city}</td>
                <td><StatusBadge status={r.status} /></td>
                <td>{r.assignedLabour?.name || "Unassigned"}</td>
                <td className="inline-actions">
                  <select
                    className="compact-select"
                    value={selectedLabour[r._id] || ""}
                    onChange={(e) =>
                      setSelectedLabour({ ...selectedLabour, [r._id]: e.target.value })
                    }
                  >
                    <option value="">Select Installer</option>
                    {labours.map((l) => (
                      <option key={l._id} value={l._id}>
                        {l.name} ({l.profile?.isAvailable === false ? "Busy" : "Available"})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => handleAssign(r._id)}
                  >
                    Assign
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
