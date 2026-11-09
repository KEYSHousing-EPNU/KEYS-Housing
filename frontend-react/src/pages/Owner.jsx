import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../auth";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB") : "—";

export default function Owner() {
  const { user } = useAuth();
  const location = useLocation();

  const isOwner = user?.role === "Owner";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOwner) return;

    let active = true;

    apiFetch("/api/owner/dashboard", { auth: true })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOwner]);

  if (!user) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Owner dashboard</h2>
          <p className="mu">Please log in with your owner account.</p>
          <Link className="b" to="/login" state={{ from: location }}>
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Owner dashboard</h2>
          <p className="mu">This page is only for property owner accounts.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w">
        <p className="mu">Loading your dashboard...</p>
      </div>
    );
  }

  if (error) {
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
    [data.stats.listings, "Listings"],
    [data.stats.approved, "Approved"],
    [data.stats.requests, "Contact requests"],
  ];

  return (
    <div className="w">
      <h2>Owner dashboard</h2>

      <div className="g3 one">
        {stats.map(([n, label]) => (
          <div className="cd" key={label}>
            <div className="st">{n}</div>
            <span className="mu">{label}</span>
          </div>
        ))}
      </div>

      <div className="cd sec tw">
        <h3>My properties</h3>
        {data.properties.length ? (
          <table>
            <thead>
              <tr>
                <th>Property</th>
                <th>Area</th>
                <th>Rent (EGP)</th>
                <th>Status</th>
                <th>Requests</th>
              </tr>
            </thead>
            <tbody>
              {data.properties.map((p) => (
                <tr key={p.property_id}>
                  <td>{p.title}</td>
                  <td>{p.area}</td>
                  <td>{p.monthly_rent.toLocaleString("en")}</td>
                  <td>{p.status}</td>
                  <td>{p.request_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mu">You have no properties yet.</p>
        )}
      </div>

      <div className="cd sec tw">
        <h3>Contact requests</h3>
        {data.requests.length ? (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Property</th>
                <th>Student</th>
                <th>Message</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.requests.map((r) => (
                <tr key={r.request_id}>
                  <td>{formatDate(r.created_at)}</td>
                  <td>{r.property_title}</td>
                  <td>
                    {r.student_name}
                    <br />
                    <small className="mu">{r.student_email}</small>
                  </td>
                  <td>{r.message}</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mu">No contact requests yet.</p>
        )}
      </div>
    </div>
  );
}
