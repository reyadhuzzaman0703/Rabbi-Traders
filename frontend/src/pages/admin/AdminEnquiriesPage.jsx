import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { adminAPI } from "../../services/api";
import { formatDate } from "../../utils/format";
import "./AdminPages.css";

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [search, setSearch] = useState("");

  const loadEnquiries = async () => {
    const res = await adminAPI.getEnquiries();
    setEnquiries(res.enquiries || []);
  };

  useEffect(() => {
    loadEnquiries().catch(() => {});
  }, []);

  const handleStatusChange = async (id, status) => {
    await adminAPI.updateEnquiry(id, status);
    await loadEnquiries();
  };

  const filteredEnquiries = search.trim()
    ? enquiries.filter((e) => {
        const term = search.trim().toLowerCase();
        return (
          e.name?.toLowerCase().includes(term) ||
          e.phone?.toLowerCase().includes(term) ||
          e.subject?.toLowerCase().includes(term) ||
          e.message?.toLowerCase().includes(term)
        );
      })
    : enquiries;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Customer Enquiries</h2>
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search customer, phone, subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Subject</th>
              <th>Message</th>
              <th>Status</th>
              <th>Date</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {filteredEnquiries.map((e) => (
              <tr key={e._id}>
                <td>
                  <strong>{e.name}</strong>
                  <div><small>{e.phone}</small></div>
                </td>
                <td>{e.subject || "General"}</td>
                <td>{e.message}</td>
                <td><StatusBadge status={e.status} /></td>
                <td>{formatDate(e.createdAt)}</td>
                <td>
                  <select
                    className="compact-select"
                    value={e.status}
                    onChange={(ev) => handleStatusChange(e._id, ev.target.value)}
                  >
                    <option value="new">new</option>
                    <option value="contacted">contacted</option>
                    <option value="resolved">resolved</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
