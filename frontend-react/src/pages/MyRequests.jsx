import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../utils";
import { Drawer } from "@lucasmarkes/hairline/react";
import { apiFetch } from "../api";
import EmptyState from "../components/EmptyState";

// Student-only page (guarded in App.jsx and again by the server).
export default function MyRequests() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch("/api/student/requests", { auth: true })
      .then((data) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="w">
      <h2>My requests</h2>
      <p className="mu">Messages you sent to property owners.</p>

      {error ? (
        <div className="cd empty">
          <p className="mu">{error}</p>
        </div>
      ) : items === null ? (
        <p className="mu">Loading...</p>
      ) : items.length === 0 ? (
        <EmptyState
          figure={<Drawer label="An empty drawer" />}
          title="No requests yet"
          text="You have not contacted any owner yet."
          to="/explore"
          action="Explore properties"
        />
      ) : (
        <div className="cd sec tw">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Property</th>
                <th>Owner</th>
                <th>Message</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.request_id}>
                  <td>{formatDate(r.created_at)}</td>
                  <td>
                    <Link to={`/apartment/${r.property_id}`}>
                      {r.property_title}
                    </Link>
                  </td>
                  <td>
                    {r.owner_name}
                    <br />
                    <small className="mu">{r.owner_email}</small>
                  </td>
                  <td>{r.message}</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
