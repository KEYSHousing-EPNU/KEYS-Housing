import { Fragment, useEffect, useState } from "react";
import { formatDate } from "../utils";
import { apiFetch, imageUrl } from "../api";
import { Cabinet, Drawer } from "@lucasmarkes/hairline/react";
import EmptyState from "../components/EmptyState";
import PhotoPicker from "../components/PhotoPicker";
import PropertyPhotos from "../components/PropertyPhotos";
import { uploadPhotos } from "../photoUpload";

const EMPTY_FORM = {
  title: "",
  description: "",
  property_type: "Apartment",
  monthly_rent: "",
  bedrooms: "1",
  bathrooms: "1",
  capacity: "1",
  is_furnished: false,
  location_id: "",
};

const STATUS_HINT = {
  Pending: "Waiting for admin approval",
  Approved: "Visible to students",
  Rejected: "Rejected by admin",
};

// Route access is checked by <RequireRole> in App.jsx (and again by the server).
export default function Owner() {
  const [data, setData] = useState(null);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formOk, setFormOk] = useState("");
  const [photos, setPhotos] = useState([]);
  const [progress, setProgress] = useState("");
  const [openPhotos, setOpenPhotos] = useState(null);

  // Call load() to refresh the dashboard (after adding a property or photos).
  const [reloadKey, setReloadKey] = useState(0);
  const load = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let active = true;

    async function fetchAll() {
      try {
        const [dashboard, locs] = await Promise.all([
          apiFetch("/api/owner/dashboard", { auth: true }),
          apiFetch("/api/locations"),
        ]);
        if (!active) return;
        setData(dashboard);
        setLocations(Array.isArray(locs) ? locs : []);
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

  const change = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
    setFormError("");
    setFormOk("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormOk("");

    if (!form.location_id) {
      setFormError("Please choose a location.");
      return;
    }

    try {
      setSaving(true);

      const res = await apiFetch("/api/owner/properties", {
        method: "POST",
        auth: true,
        body: {
          title: form.title.trim(),
          description: form.description.trim() || null,
          property_type: form.property_type,
          monthly_rent: Number(form.monthly_rent),
          bedrooms: Number(form.bedrooms),
          bathrooms: Number(form.bathrooms),
          capacity: Number(form.capacity),
          is_furnished: form.is_furnished,
          location_id: Number(form.location_id),
        },
      });

      let note = res.message;

      if (photos.length) {
        const { failed } = await uploadPhotos(
          res.property_id,
          photos,
          (n, total) => setProgress(`Uploading photo ${n} of ${total}...`)
        );
        if (failed) {
          note += ` ${failed} photo${failed > 1 ? "s" : ""} could not be uploaded - add them from "My properties".`;
        }
      }

      setFormOk(note);
      setForm(EMPTY_FORM);
      setPhotos([]);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
      setProgress("");
    }
  };

  if (loading) {
    return (
      <div className="w">
        <p className="mu">Loading your dashboard...</p>
      </div>
    );
  }

  if (error || !data) {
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
    [data.stats.listings - data.stats.approved, "Not public yet"],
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

      <div className="cd sec">
        <h3>Add a property</h3>
        <p className="mu">
          New listings are reviewed by an admin before students can see them.
        </p>

        <form className="role-form" onSubmit={submit}>
          <label className="wide">
            Title
            <input
              name="title"
              value={form.title}
              onChange={change}
              minLength={3}
              maxLength={200}
              required
            />
          </label>

          <label>
            Type
            <select name="property_type" value={form.property_type} onChange={change}>
              <option value="Apartment">Apartment</option>
              <option value="Room">Room</option>
            </select>
          </label>

          <label>
            Location
            <select name="location_id" value={form.location_id} onChange={change} required>
              <option value="">Choose…</option>
              {locations.map((l) => (
                <option key={l.location_id} value={l.location_id}>
                  {[l.district, l.city].filter(Boolean).join(" — ") ||
                    l.governorate}
                </option>
              ))}
            </select>
          </label>

          <label>
            Monthly rent (EGP)
            <input
              type="number"
              name="monthly_rent"
              value={form.monthly_rent}
              onChange={change}
              min="1"
              step="1"
              required
            />
          </label>

          <label>
            Bedrooms
            <input type="number" name="bedrooms" value={form.bedrooms}
              onChange={change} min="0" max="20" required />
          </label>

          <label>
            Bathrooms
            <input type="number" name="bathrooms" value={form.bathrooms}
              onChange={change} min="0" max="20" required />
          </label>

          <label>
            Capacity (people)
            <input type="number" name="capacity" value={form.capacity}
              onChange={change} min="1" max="50" required />
          </label>

          <label className="wide">
            Description
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={change}
              maxLength={2000}
            />
          </label>

          <label className="check">
            <input
              type="checkbox"
              name="is_furnished"
              checked={form.is_furnished}
              onChange={change}
            />
            Furnished
          </label>

          <div className="wide">
            <span className="pp-title">Photos (optional)</span>
            <PhotoPicker files={photos} onChange={setPhotos} disabled={saving} />
          </div>

          {formError && <p className="role-err wide">{formError}</p>}
          {formOk && <p className="msg wide">{formOk}</p>}

          <button className="b wide" type="submit" disabled={saving}>
            {saving ? progress || "Saving..." : "Submit for approval"}
          </button>
        </form>
      </div>

      <div className="cd sec tw">
        <h3>My properties</h3>
        {data.properties.length ? (
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Property</th>
                <th>Area</th>
                <th>Rent (EGP)</th>
                <th>Status</th>
                <th>Requests</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.properties.map((p) => (
                <Fragment key={p.property_id}>
                  <tr>
                    <td>
                      {p.images?.[0] ? (
                        <img
                          className="ow-thumb"
                          src={imageUrl(p.images[0])}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <span className="ow-thumb ow-thumb-empty">⌂</span>
                      )}
                    </td>
                    <td>{p.title}</td>
                    <td>{p.area}</td>
                    <td>{p.monthly_rent.toLocaleString("en")}</td>
                    <td>
                      <span className={`pill pill-${String(p.status).toLowerCase()}`}>
                        {p.status}
                      </span>
                      <br />
                      <small className="mu">{STATUS_HINT[p.status] || ""}</small>
                    </td>
                    <td>{p.request_count}</td>
                    <td>
                      <button
                        type="button"
                        className="b bo ow-photos-btn"
                        onClick={() =>
                          setOpenPhotos(openPhotos === p.property_id ? null : p.property_id)
                        }
                      >
                        Photos ({p.images?.length || 0})
                      </button>
                    </td>
                  </tr>
                  {openPhotos === p.property_id && (
                    <tr className="ow-photos-row">
                      <td colSpan={7}>
                        <PropertyPhotos property={p} onChanged={load} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState
            figure={<Cabinet label="A cabinet of blades" />}
            title="No properties yet"
            text="Add your first property above. It appears here once you submit it."
          />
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
          <EmptyState
            figure={<Drawer label="An empty drawer" />}
            title="No contact requests yet"
            text="Students' messages about your properties will show up here."
          />
        )}
      </div>
    </div>
  );
}
