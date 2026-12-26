import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge";
import { serviceAPI } from "../../services/api";
import { formatDate } from "../../utils/format";
import "../admin/AdminPages.css";

export default function LabourDashboardPage() {
  const [profile, setProfile] = useState({
    skills: "",
    experienceYears: 0,
    serviceLocations: "",
    bio: "",
    isAvailable: true,
    completedJobsCount: 0,
  });
  const [jobs, setJobs] = useState([]);
  const [msg, setMsg] = useState("");

  const loadData = async () => {
    const [profRes, jobsRes] = await Promise.all([
      serviceAPI.getLabourProfile(),
      serviceAPI.getLabourJobs(),
    ]);
    const p = profRes.profile || {};
    setProfile({
      skills: (p.skills || []).join(", "),
      experienceYears: p.experienceYears || 0,
      serviceLocations: (p.serviceLocations || []).join(", "),
      bio: p.bio || "",
      isAvailable: p.isAvailable !== false,
      completedJobsCount: p.completedJobsCount || 0,
    });
    setJobs(jobsRes.jobs || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      const res = await serviceAPI.updateLabourProfile({
        skills: profile.skills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(profile.experienceYears) || 0,
        serviceLocations: profile.serviceLocations.split(",").map((s) => s.trim()).filter(Boolean),
        bio: profile.bio,
        isAvailable: profile.isAvailable,
      });
      setMsg(res.message);
    } catch (err) {
      setMsg(err.message || "Failed to update profile.");
    }
  };

  const handleRespond = async (id, action) => {
    await serviceAPI.respondToJob(id, action);
    await loadData();
  };

  const handleProgress = async (id, status) => {
    await serviceAPI.updateJobProgress(id, status);
    await loadData();
  };

  return (
    <div>
      <div className="admin-panel-header">
        <h2>Installer Portal</h2>
        <span>Completed Jobs: <strong>{profile.completedJobsCount}</strong></span>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      <form className="card-box" onSubmit={handleSaveProfile}>
        <h3>My Installer Profile</h3>
        <div className="admin-form-grid">
          <div className="form-group">
            <label>Skills (comma-separated)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Floor Tiles, Commode Fitting, Plumbing"
              value={profile.skills}
              onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Experience (Years)</label>
            <input
              type="number"
              className="form-control"
              value={profile.experienceYears}
              onChange={(e) => setProfile({ ...profile, experienceYears: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Service Locations (comma-separated)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Dhaka, Jashore, Khulna"
              value={profile.serviceLocations}
              onChange={(e) => setProfile({ ...profile, serviceLocations: e.target.value })}
            />
          </div>
        </div>
        <div className="form-group">
          <label>Bio</label>
          <textarea
            rows="2"
            className="form-control"
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
          ></textarea>
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={profile.isAvailable}
            onChange={(e) => setProfile({ ...profile, isAvailable: e.target.checked })}
          />
          <span>Available for New Assignments</span>
        </label>
        <button type="submit" className="btn-primary btn-sm">Save Profile</button>
      </form>

      <div className="card-box">
        <h3>Assigned Installation Jobs</h3>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request #</th>
                <th>Service</th>
                <th>Customer &amp; Address</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j._id}>
                  <td>
                    <strong>{j.requestNumber}</strong>
                    <div><small>{formatDate(j.createdAt)}</small></div>
                  </td>
                  <td>{j.serviceType}</td>
                  <td>
                    {j.address?.fullName} ({j.address?.phone})
                    <div><small>{j.address?.addressLine}, {j.address?.city}</small></div>
                  </td>
                  <td>{j.description}</td>
                  <td><StatusBadge status={j.status} /></td>
                  <td className="inline-actions">
                    {j.status === "Assigned" && (
                      <>
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => handleRespond(j._id, "accept")}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => handleRespond(j._id, "reject")}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {j.status === "Accepted" && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => handleProgress(j._id, "In Progress")}
                      >
                        Start Work
                      </button>
                    )}
                    {j.status === "In Progress" && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => handleProgress(j._id, "Completed")}
                      >
                        Mark Completed
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr>
                  <td colSpan="6">No jobs assigned yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
