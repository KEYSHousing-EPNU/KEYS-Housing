import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../utils";
import { Drawer } from "@lucasmarkes/hairline/react";
import { apiFetch } from "../api";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../auth";

const TABS = [
  ["properties", "Properties"],
  ["users", "Users"],
  ["requests", "Contact requests"],
];

// Admin-only page (guarded in App.jsx; every endpoint is checked by the server).
export default function Admin() {
  const { user } = useAuth();

  const [tab, setTab] = useState("properties");
  const [filter, setFilter] = useState("Pending");

  const [overview, setOverview] = useState(null);
  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null); // id of the row being changed

  // Call loadAll() to refresh every table after a change.
  const [reloadKey, setReloadKey] = useState(0);
  const loadAll = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let active = true;

    async function fetchAll() {
      try {
        const [o, p, u, r] = await Promise.all([
          apiFetch("/api/admin/overview", { auth: true }),
          apiFetch("/api/admin/properties", { auth: true }),
          apiFetch("/api/admin/users", { auth: true }),
          apiFetch("/api/admin/contact-requests", { auth: true }),
        ]);
        if (!active) return;
        setOverview(o);
        setProperties(p);
        setUsers(u);
        setRequests(r);
        setError("");
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchAll();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const setStatus = async (id, status) => {
    setBusy(`p${id}`);
    try {
      await apiFetch(`/api/admin/properties/${id}/status`, {
        method: "POST",
        auth: true,
        body: { status },
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const setActive = async (id, is_active) => {
    setBusy(`u${id}`);
    try {
      await apiFetch(`/api/admin/users/${id}/active`, {
        method: "POST",
        auth: true,
        body: { is_active },
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="w">
        <p className="mu">Loading admin panel...</p>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Something went wrong</h2>
          <p className="mu">{error}</p>
        </div>
      </div>
    );
  }

  const stats = [
    [overview.properties.pending, "Waiting for approval"],
    [overview.properties.approved, "Approved listings"],
    [overview.users.students, "Students"],
    [overview.users.owners, "Owners"],
    [overview.contact_requests, "Contact requests"],
  ];

  const shownProperties =
    filter === "All"
      ? properties
      : properties.filter((p) => p.status === filter);

  return (
    <div className="w">
      <h2>Admin panel</h2>

      {error && <p className="role-err">{error}</p>}

      <div className="g3 one">
        {stats.map(([n, label]) => (
          <div className="cd" key={label}>
            <div className="st">{n}</div>
            <span className="mu">{label}</span>
          </div>
        ))}
      </div>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`tab ${tab === key ? "on" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "properties" && (
        <div className="cd sec tw">
          <div className="row-between">
            <h3>Properties</h3>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {["Pending", "Approved", "Rejected", "All"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {shownProperties.length ? (
            <table>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Owner</th>
                  <th>Rent (EGP)</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shownProperties.map((p) => (
                  <tr key={p.property_id}>
                    <td>
                      {p.status === "Approved" ? (
                        <Link to={`/apartment/${p.property_id}`}>{p.title}</Link>
                      ) : (
                        p.title
                      )}
                      <br />
                      <small className="mu">
                        {p.property_type} · {p.area} · {formatDate(p.created_at)}
                      </small>
                    </td>
                    <td>
                      {p.owner_name}
                      <br />
                      <small className="mu">{p.owner_email}</small>
                    </td>
                    <td>{p.monthly_rent.toLocaleString("en")}</td>
                    <td>
                      <span className={`pill pill-${p.status.toLowerCase()}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="acts">
                      {p.status !== "Approved" && (
                        <button
                          type="button"
                          className="b bs"
                          disabled={busy === `p${p.property_id}`}
                          onClick={() => setStatus(p.property_id, "Approved")}
                        >
                          Approve
                        </button>
                      )}
                      {p.status !== "Rejected" && (
                        <button
                          type="button"
                          className="b bs bs-danger"
                          disabled={busy === `p${p.property_id}`}
                          onClick={() => setStatus(p.property_id, "Rejected")}
                        >
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mu">No properties in this list.</p>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="cd sec tw">
          <h3>Users</h3>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.full_name}</td>
                  <td>
                    {u.email}
                    {u.phone && (
                      <>
                        <br />
                        <small className="mu">{u.phone}</small>
                      </>
                    )}
                  </td>
                  <td>{u.role}</td>
                  <td>
                    <span className={`pill ${u.is_active ? "pill-approved" : "pill-rejected"}`}>
                      {u.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="acts">
                    {u.user_id === user.user_id ? (
                      <small className="mu">You</small>
                    ) : (
                      <button
                        type="button"
                        className={`b bs ${u.is_active ? "bs-danger" : ""}`}
                        disabled={busy === `u${u.user_id}`}
                        onClick={() => setActive(u.user_id, !u.is_active)}
                      >
                        {u.is_active ? "Disable" : "Enable"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "requests" && (
        <div className="cd sec tw">
          <h3>Latest contact requests</h3>
          {requests.length ? (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Property</th>
                  <th>Student</th>
                  <th>Owner</th>
                  <th>Message</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.request_id}>
                    <td>{formatDate(r.created_at)}</td>
                    <td>{r.property_title}</td>
                    <td>{r.student_name}</td>
                    <td>{r.owner_name}</td>
                    <td>{r.message}</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              figure={<Drawer label="An empty drawer" />}
              title="No contact requests yet"
            />
          )}
        </div>
      )}
    </div>
  );
}
