
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AptCard from "../components/AptCard";
import { useFav } from "../store";
import { apiFetch, imageUrl, primaryImage } from "../api";
import { useAuth } from "../auth";
import NotFound from "./NotFound";

export default function Details() {
  const { id } = useParams();
  const { fav, toggle } = useFav();
  const { user } = useAuth();
  const role = user?.role;
  const isStudentView = !role || role === "Student";

  const [property, setProperty] = useState(null);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePhoto, setActivePhoto] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProperty() {
      try {
        setLoading(true);
        setError("");
        setActivePhoto(0);

        const data = await apiFetch("/api/properties");

        if (!Array.isArray(data)) {
          throw new Error("Unexpected response from server.");
        }

        if (active) {
          setProperties(data);
          const selected = data.find(
            (item) => String(item.property_id) === String(id)
          );
          setProperty(selected || null);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProperty();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="w dt-center">
        <div className="dt-loader" />
        <p className="mu">Loading property details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Something went wrong</h2>
          <p className="mu">{error}</p>
          <button className="b" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!property) return <NotFound />;

  const location = property.location || {};
  const area =
    location.district || location.city || location.governorate || "Location unavailable";

  const price = Number(property.monthly_rent || 0);
  const bedrooms = property.bedrooms ?? "—";
  const bathrooms = property.bathrooms ?? "—";
  const capacity = property.capacity ?? "—";

  const amenities = Array.isArray(property.amenities)
    ? property.amenities
    : [];

  const images = Array.isArray(property.images)
    ? property.images
      .map((image) =>
        typeof image === "string"
          ? image
          : image?.image_url || image?.url || image?.file_url
      )
      .filter(Boolean)
      .map(imageUrl)
    : [];

  const similar = properties
    .filter(
      (item) =>
        item.property_id !== property.property_id &&
        item.status === "Approved"
    )
    .slice(0, 3)
    .map((item) => ({
      id: item.property_id,
      name: item.title,
      area:
        item.location?.district ||
        item.location?.city ||
        "Unknown",
      beds: item.bedrooms,
      price: Number(item.monthly_rent),
      match: null,
      type: item.property_type,
      bathrooms: item.bathrooms,
      furnished: item.is_furnished,
      image: primaryImage(item.images),
    }));

  return (
    <div className="w dt-page">
      <style>{`
        .dt-page { padding-top: 1.5rem; }

        .dt-breadcrumb {
          display: flex;
          align-items: center;
          gap: .6rem;
          color: var(--mu);
          font-size: .9rem;
          margin-bottom: 1.4rem;
        }

        .dt-breadcrumb a {
          color: var(--s);
          font-weight: 600;
        }

        .dt-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 1rem;
          margin-bottom: 1.3rem;
          flex-wrap: wrap;
        }

        .dt-heading h1 {
          font-size: clamp(1.7rem, 4vw, 2.3rem);
          margin-bottom: .45rem;
        }

        .dt-location {
          color: var(--mu);
          display: flex;
          align-items: center;
          gap: .4rem;
        }

        .dt-gallery {
          display: grid;
          grid-template-columns: 1.7fr 1fr;
          gap: .8rem;
          margin-bottom: 1.8rem;
        }

        .dt-main-image {
          min-height: 350px;
          border-radius: 18px;
          overflow: hidden;
          background: linear-gradient(135deg, #11529A, #296FBB);
          position: relative;
        }

        .dt-main-image img,
        .dt-side-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .dt-placeholder {
          height: 100%;
          min-height: inherit;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          color: white;
          gap: .5rem;
          background:
            radial-gradient(circle at 75% 20%, #ffffff25, transparent 35%),
            linear-gradient(135deg, #11529A, #296FBB);
        }

        .dt-placeholder span {
          font-size: 4rem;
        }

        .dt-placeholder small {
          opacity: .8;
        }

        .dt-side-gallery {
          display: grid;
          grid-template-rows: 1fr 1fr;
          gap: .8rem;
          min-height: 350px;
        }

        .dt-side-image {
          border-radius: 15px;
          overflow: hidden;
          background: var(--s);
          min-height: 0;
        }

        .dt-photo-placeholder {
          height: 100%;
          display: grid;
          place-items: center;
          color: white;
          font-size: 2.5rem;
          background: linear-gradient(145deg, #296FBB, #11529A);
        }

        .dt-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 320px;
          gap: 1.5rem;
          align-items: start;
        }

        .dt-section {
          background: var(--cd);
          border: 1px solid var(--g);
          border-radius: 16px;
          padding: 1.35rem;
          margin-bottom: 1rem;
        }

        .dt-section h2 {
          font-size: 1.2rem;
          margin-bottom: 1rem;
        }

        .dt-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: .8rem;
          margin-bottom: 1rem;
        }

        .dt-stat {
          background: var(--bg);
          border: 1px solid var(--g);
          border-radius: 13px;
          padding: 1rem .5rem;
          text-align: center;
        }

        .dt-stat strong {
          display: block;
          font-size: 1.45rem;
          color: var(--h);
        }

        .dt-stat span {
          font-size: .8rem;
          color: var(--mu);
        }

        .dt-description {
          color: var(--mu);
          line-height: 1.9;
          white-space: pre-line;
        }

        .dt-tags {
          display: flex;
          flex-wrap: wrap;
          gap: .6rem;
        }

        .dt-tag {
          padding: .45rem .8rem;
          border: 1px solid var(--g);
          border-radius: 9px;
          color: var(--mu);
          font-size: .88rem;
          background: var(--bg);
        }

        .dt-info-row {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
          padding: .75rem 0;
          border-bottom: 1px solid var(--g);
        }

        .dt-info-row:last-child {
          border-bottom: 0;
        }

        .dt-info-row span:first-child {
          color: var(--mu);
        }

        .dt-info-row strong {
          text-align: end;
          overflow-wrap: anywhere;
        }

        .dt-sidebar {
          position: sticky;
          top: 90px;
        }

        .dt-price-card {
          border: 1px solid var(--g);
          border-radius: 16px;
          padding: 1.3rem;
          background: var(--cd);
          box-shadow: 0 5px 20px #11529a12;
        }

        .dt-price {
          font-size: 2rem;
          color: var(--h);
          font-weight: 800;
        }

        .dt-price small {
          font-size: .85rem;
          color: var(--mu);
          font-weight: 400;
        }

        .dt-divider {
          height: 1px;
          background: var(--g);
          margin: 1rem 0;
        }

        .dt-save {
          width: 100%;
          margin-top: .7rem;
          padding: .65rem;
          background: transparent;
          color: var(--p);
          border: 1px solid var(--p);
          border-radius: 10px;
          font: inherit;
          cursor: pointer;
          font-weight: 600;
        }

        .dt-save:hover {
          background: var(--p);
          color: white;
        }

        .dt-status {
          display: inline-block;
          border-radius: 99px;
          padding: .3rem .7rem;
          font-size: .78rem;
          background: #e8f5ed;
          color: #267447;
        }

        .dt-center {
          text-align: center;
          padding-top: 5rem;
          padding-bottom: 5rem;
        }

        .dt-loader {
          width: 38px;
          height: 38px;
          border: 4px solid var(--g);
          border-top-color: var(--s);
          border-radius: 50%;
          animation: dt-spin .8s linear infinite;
          margin: 0 auto 1rem;
        }

        @keyframes dt-spin {
          to { transform: rotate(360deg); }
        }

        @media(max-width: 800px) {
          .dt-layout { grid-template-columns: 1fr; }
          .dt-sidebar { position: static; }
          .dt-gallery { grid-template-columns: 1fr; }
          .dt-main-image { min-height: 250px; }
          .dt-side-gallery {
            grid-template-columns: 1fr 1fr;
            grid-template-rows: 120px;
            min-height: auto;
          }
        }

        @media(max-width: 480px) {
          .dt-stats { gap: .4rem; }
          .dt-stat { padding: .8rem .2rem; }
          .dt-stat strong { font-size: 1.2rem; }
          .dt-section { padding: 1rem; }
        }
      `}</style>

      <div className="dt-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/explore">Explore</Link>
        <span>/</span>
        <span>Property details</span>
      </div>

      <div className="dt-heading">
        <div>
          <h1>{property.title}</h1>
          <div className="dt-location">
            <span>📍</span>
            <span>{area}</span>
            {location.address && <span> · {location.address}</span>}
          </div>
        </div>

        {property.status === "Approved" && (
          <span className="dt-status">Approved listing</span>
        )}
      </div>

      <div className="dt-gallery">
        <div className="dt-main-image">
          {images[activePhoto] ? (
            <img
              key={images[activePhoto]}
              className="dt-fade-img"
              src={images[activePhoto]}
              alt={property.title}
            />
          ) : (
            <div className="dt-placeholder">
              <span>⌂</span>
              <strong>KEYS Housing</strong>
              <small>Property preview</small>
            </div>
          )}
        </div>

        <div className="dt-side-gallery">
          {images.length > 1 ? (
            images
              .map((src, index) => ({ src, index }))
              .filter(({ index }) => index !== activePhoto)
              .slice(0, 2)
              .map(({ src, index }) => (
                <button
                  type="button"
                  className="dt-side-image dt-clickable"
                  key={src}
                  onClick={() => setActivePhoto(index)}
                  aria-label={`Show photo ${index + 1}`}
                >
                  <img src={src} alt={`${property.title} ${index + 1}`} loading="lazy" />
                </button>
              ))
          ) : (
            [0, 1].map((n) => (
              <div className="dt-side-image" key={n}>
                <div className="dt-photo-placeholder">⌂</div>
              </div>
            ))
          )}
        </div>
      </div>

      {images.length > 3 && (
        <div className="dt-thumbs">
          {images.map((src, index) => (
            <button
              type="button"
              key={src}
              className={`dt-thumb ${index === activePhoto ? "is-active" : ""}`}
              onClick={() => setActivePhoto(index)}
              aria-label={`Show photo ${index + 1}`}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="dt-layout">
        <main>
          <section className="dt-section">
            <h2>Property overview</h2>

            <div className="dt-stats">
              <div className="dt-stat">
                <strong>{bedrooms}</strong>
                <span>Bedrooms</span>
              </div>

              <div className="dt-stat">
                <strong>{bathrooms}</strong>
                <span>Bathrooms</span>
              </div>

              <div className="dt-stat">
                <strong>{capacity}</strong>
                <span>Capacity</span>
              </div>
            </div>

            <div className="dt-info-row">
              <span>Property type</span>
              <strong>{property.property_type || "—"}</strong>
            </div>

            <div className="dt-info-row">
              <span>Furnished</span>
              <strong>
                {property.is_furnished === true
                  ? "Yes"
                  : property.is_furnished === false
                    ? "No"
                    : "Not specified"}
              </strong>
            </div>
          </section>

          <section className="dt-section">
            <h2>About this property</h2>
            <p className="dt-description">
              {property.description || "No description available yet."}
            </p>
          </section>

          <section className="dt-section">
            <h2>Location details</h2>

            {[
              ["Governorate", location.governorate],
              ["City", location.city],
              ["District", location.district],
              ["Address", location.address],
            ]
              .filter((item) => item[1])
              .map(([label, value]) => (
                <div className="dt-info-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}

            {!location.governorate &&
              !location.city &&
              !location.district &&
              !location.address && (
                <p className="mu">Location details are not available.</p>
              )}
          </section>

          <section className="dt-section">
            <h2>Amenities & services</h2>

            {amenities.length > 0 ? (
              <div className="dt-tags">
                {amenities.map((item, index) => {
                  const name =
                    typeof item === "string"
                      ? item
                      : item?.name || item?.amenity_name;

                  return name ? (
                    <span className="dt-tag" key={index}>
                      ✓ {name}
                    </span>
                  ) : null;
                })}
              </div>
            ) : (
              <p className="mu">No amenities have been added yet.</p>
            )}
          </section>
        </main>

        <aside className="dt-sidebar">
          <div className="dt-price-card">
            <span className="mu">Monthly rent</span>

            <div className="dt-price">
              {price.toLocaleString("en")}
              <small> EGP / month</small>
            </div>

            <div className="dt-divider" />

            <div className="dt-info-row">
              <span>Property type</span>
              <strong>{property.property_type || "—"}</strong>
            </div>

            <div className="dt-info-row">
              <span>Bedrooms</span>
              <strong>{bedrooms}</strong>
            </div>

            <div className="dt-info-row">
              <span>Capacity</span>
              <strong>{capacity}</strong>
            </div>

            <div className="dt-divider" />

            {isStudentView ? (
              <>
                <Link
                  className="b blk"
                  to="/contact"
                  state={{
                    propertyId: property.property_id,
                    propertyTitle: property.title,
                    ownerId: property.owner_id,
                  }}
                >
                  Contact owner
                </Link>

                <button
                  className="dt-save"
                  onClick={() => toggle(property.property_id)}
                >
                  {fav.has(property.property_id)
                    ? "♥ Saved to favorites"
                    : "♡ Save to favorites"}
                </button>
              </>
            ) : (
              <p className="mu">
                {role === "Admin"
                  ? "Viewing as admin. Approve or reject listings from the Admin panel."
                  : "Only student accounts can contact owners."}
              </p>
            )}
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="sec">
          <h2>Similar properties</h2>
          <p className="mu">Explore other available places.</p>

          <div className="g3">
            {similar.map((item) => (
              <AptCard key={item.id} a={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
