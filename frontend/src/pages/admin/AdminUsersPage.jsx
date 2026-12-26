import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { userAPI } from "../../services/api";
import { formatDate } from "../../utils/format";
import "./AdminPages.css";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const loadUsers = async () => {
    const res = await userAPI.getAllUsers({ role: roleFilter, limit: 100 });
    setUsers(res.users || []);
  };

  useEffect(() => {
    loadUsers().catch(() => {});
  }, [roleFilter]);

  const handleRoleChange = async (userId, role) => {
    try {
      const res = await userAPI.updateUserRole(userId, role);
      setMsg(res.message);
      await loadUsers();
    } catch (err) {
      setMsg(err.message || "Failed to update role.");
    }
  };

  const handleToggleStatus = async (u) => {
    try {
      const res = await userAPI.updateUserStatus(u._id, !u.isActive);
      setMsg(res.message);
      await loadUsers();
    } catch (err) {
      setMsg(err.message || "Failed to update status.");
    }
  };

  const filteredUsers = search.trim()
    ? users.filter((u) => {
        const term = search.trim().toLowerCase();
        return (
          u.name?.toLowerCase().includes(term) ||
          u.phone?.toLowerCase().includes(term) ||
          u.email?.toLowerCase().includes(term) ||
          u.role?.toLowerCase().includes(term)
        );
      })
    : users;

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Users &amp; Labour Accounts</h2>
        <div className="inline-actions">
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search name, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="compact-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="customer">Customer</option>
            <option value="labour">Labour / Installer</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u._id}>
                <td><strong>{u.name}</strong></td>
                <td>{u.phone}</td>
                <td>{u.email || "-"}</td>
                <td>
                  <select
                    className="compact-select"
                    value={u.role}
                    onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  >
                    <option value="customer">customer</option>
                    <option value="labour">labour</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td><StatusBadge status={u.isActive ? "active" : "inactive"} /></td>
                <td>{formatDate(u.createdAt)}</td>
                <td>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => handleToggleStatus(u)}
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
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
