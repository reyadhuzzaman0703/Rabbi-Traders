import "./StatusBadge.css";

const STATUS_CLASS_MAP = {
  Delivered: "status-success",
  Completed: "status-success",
  paid: "status-success",
  verified: "status-success",
  active: "status-success",
  resolved: "status-success",

  Pending: "status-warning",
  pending: "status-warning",
  submitted: "status-warning",
  new: "status-warning",

  Confirmed: "status-info",
  Processing: "status-info",
  "Ready for Delivery": "status-info",
  Shipped: "status-info",
  Assigned: "status-info",
  Accepted: "status-info",
  "In Progress": "status-info",
  contacted: "status-info",

  Cancelled: "status-danger",
  Rejected: "status-danger",
  rejected: "status-danger",
  inactive: "status-danger",
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || "status-neutral";
  return <span className={`status-badge ${cls}`}>{status}</span>;
}
