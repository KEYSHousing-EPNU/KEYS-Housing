import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plug } from "@lucasmarkes/hairline/react";
import { apiFetch } from "../api";
import { useAuth } from "../auth";

export default function Contact() {
  const location = useLocation();
  const { user } = useAuth();

  const propertyId = location.state?.propertyId;
  const propertyTitle = location.state?.propertyTitle;

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!propertyId) {
      setError("Property information is missing. Please select a property first.");
      return;
    }

    if (!user) {
      setError("Please log in to contact the owner.");
      return;
    }

    if (message.trim().length < 5) {
      setError("Message must contain at least 5 characters.");
      return;
    }

    try {
      setLoading(true);

      // The server knows who you are from your login token.
      const data = await apiFetch("/api/contact-requests", {
        method: "POST",
        auth: true,
        body: {
          property_id: Number(propertyId),
          message: message.trim(),
        },
      });

      setResult(data.request);
      setMessage("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w" style={{ padding: "2rem 0 3rem" }}>
      <div
        className="cd"
        style={{ maxWidth: "650px", margin: "0 auto", padding: "2rem" }}
      >
        <div className="hl-fig on-card fig140">
          <Plug label="A plug and a socket" />
        </div>

        <h2>Contact Property Owner</h2>

        <p className="mu" style={{ margin: "0.7rem 0 1.5rem" }}>
          Send a message to the owner about this property.
        </p>

        {!propertyId ? (
          <>
            <p className="mu">No property selected.</p>
            <Link className="b" to="/explore">
              Explore Properties
            </Link>
          </>
        ) : (
          <>
            <div
              style={{
                padding: "1rem",
                background: "var(--bg)",
                border: "1px solid var(--g)",
                borderRadius: "12px",
                marginBottom: "1.5rem",
              }}
            >
              <small className="mu">Selected property</small>
              <h3>{propertyTitle || `Property #${propertyId}`}</h3>
            </div>

            {result ? (
              <div
                style={{
                  padding: "1.2rem",
                  borderRadius: "12px",
                  background: "#e8f5ed",
                  color: "#267447",
                }}
              >
                <h3>Request submitted successfully!</h3>
                <p style={{ marginTop: ".7rem" }}>
                  Your request has been saved.
                </p>

                <p style={{ marginTop: ".7rem" }}>
                  <strong>Request ID:</strong> {result.request_id}
                </p>
                <p>
                  <strong>Owner:</strong> {result.owner_name}
                </p>
                <p>
                  <strong>Owner Email:</strong> {result.owner_email}
                </p>
                <p>
                  <strong>Status:</strong> {result.status}
                </p>

                <Link
                  className="b"
                  to={`/apartment/${propertyId}`}
                  style={{ display: "inline-block", marginTop: "1rem" }}
                >
                  Back to Property
                </Link>
              </div>
            ) : !user ? (
              <>
                <p className="mu" style={{ marginBottom: "1rem" }}>
                  Please log in with your student account to send a
                  message to the owner.
                </p>

                <Link
                  className="b"
                  to="/login"
                  state={{ from: location }}
                >
                  Log in to continue
                </Link>
              </>
            ) : user.role !== "Student" ? (
              <p className="mu">
                Only student accounts can send contact requests.
              </p>
            ) : (
              <form onSubmit={handleSubmit}>
                <label
                  style={{
                    display: "block",
                    fontWeight: 600,
                    marginBottom: ".6rem",
                  }}
                >
                  Your Message
                </label>

                <textarea
                  rows="6"
                  required
                  minLength={5}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hello, I am interested in this property. Could you please provide more details?"
                  style={{
                    width: "100%",
                    padding: "1rem",
                    border: "1px solid var(--g)",
                    borderRadius: "10px",
                    background: "var(--bg)",
                    color: "var(--h)",
                    font: "inherit",
                    resize: "vertical",
                  }}
                />

                <small className="mu">
                  {message.length}/1000 characters
                </small>

                {error && (
                  <p style={{ color: "#d32f2f", margin: "1rem 0" }}>
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="b blk"
                  disabled={loading}
                  style={{
                    width: "100%",
                    marginTop: "1rem",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Sending..." : "Send Contact Request"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}