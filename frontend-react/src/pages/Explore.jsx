
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Sieve } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";
import { apiFetch, primaryImage } from "../api";

export default function Explore() {
  const [searchParams] = useSearchParams();

  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [area, setArea] = useState("");
  // null = "no limit chosen yet": the slider then sits at the highest rent
  // in the data, so expensive listings are not silently hidden.
  const [max, setMax] = useState(null);
  const [beds, setBeds] = useState("");
  const [sort, setSort] = useState("default");

  // Bumping this number re-runs the loading effect ("Try again" button)
  const [reloadKey, setReloadKey] = useState(0);

  const fetchApartments = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await apiFetch("/api/properties");

        if (!Array.isArray(data)) {
          throw new Error("Unexpected response from the server.");
        }

        const mappedData = data.map((p) => ({
          id: p.property_id,
          name: p.title || "Untitled",
          area:
            p.location?.district ||
            p.location?.city ||
            "Unknown",
          beds: p.bedrooms,
          price: Number(p.monthly_rent),
          match: null,
          type: p.property_type,
          bathrooms: p.bathrooms,
          furnished: p.is_furnished,
          image: primaryImage(p.images),
        }));

        if (active) setApartments(mappedData);
      } catch (err) {
        if (active) {
          setError(
            err.message ||
              "Unable to connect to the server. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const areas = useMemo(
    () => [...new Set(apartments.map((a) => a.area))],
    [apartments]
  );

  // Highest rent in the data, rounded up to the slider step (min 1,000)
  const priceCeiling = useMemo(() => {
    const highest = Math.max(0, ...apartments.map((a) => a.price || 0));
    return Math.max(1000, Math.ceil(highest / 100) * 100);
  }, [apartments]);

  const maxPrice = max ?? priceCeiling;

  const results = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const filtered = apartments.filter((a) => {
      const matchesSearch =
        !keyword ||
        a.name.toLowerCase().includes(keyword) ||
        a.area.toLowerCase().includes(keyword);

      const matchesArea = !area || a.area === area;
      const matchesBeds = !beds || a.beds === Number(beds);

      return matchesSearch && matchesArea && matchesBeds && a.price <= maxPrice;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "price-low") return a.price - b.price;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "name") return a.name.localeCompare(b.name);
      return a.id - b.id;
    });
  }, [apartments, search, area, beds, maxPrice, sort]);

  const reset = () => {
    setSearch("");
    setArea("");
    setMax(null);
    setBeds("");
    setSort("default");
  };

  const hasFilters =
    search.trim() !== "" ||
    area !== "" ||
    max !== null ||
    beds !== "" ||
    sort !== "default";

  return (
    <main className="explore-page">
      <section className="explore-hero">
        <div className="explore-hero-content">
          <span className="explore-eyebrow">
            <span className="eyebrow-dot" />
            FIND YOUR STUDENT HOME
          </span>

          <h1>
            Find a place
            <br />
            <span>that feels like home.</span>
          </h1>

          <p>
            Explore student-friendly homes, compare prices, and find
            the right place for your university life.
          </p>

          <div className="explore-stats">
            <div>
              <strong>{apartments.length}</strong>
              <span>Available listings</span>
            </div>
            <div className="explore-stat-divider" />
            <div>
              <strong>{areas.length}</strong>
              <span>Areas to explore</span>
            </div>
          </div>
        </div>

        <div className="explore-hero-decoration">
          <div className="explore-orbit orbit-one" />
          <div className="explore-orbit orbit-two" />
          <div className="explore-house-icon">
            <span>⌂</span>
            <small>YOUR NEXT HOME</small>
          </div>
          <span className="floating-dot dot-one" />
          <span className="floating-dot dot-two" />
          <span className="floating-dot dot-three" />
        </div>
      </section>

      <section className="explore-content">
        <div className="explore-heading">
          <div>
            <span className="section-kicker">DISCOVER YOUR OPTIONS</span>
            <h2>Explore apartments</h2>
            <p>Find the right home based on your needs and budget.</p>
          </div>
          <span className="explore-total">
            {loading ? "..." : `${results.length} results`}
          </span>
        </div>

        <div className="explore-search">
          <span className="search-symbol">⌕</span>
          <input
            type="text"
            placeholder="Search by apartment name or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="clear-search"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="explore-filter-panel">
          <div className="filter-panel-heading">
            <div>
              <span className="filter-icon">☷</span>
              <strong>Filters</strong>
            </div>

            {hasFilters && (
              <button className="reset-filters" onClick={reset}>
                Reset all
              </button>
            )}
          </div>

          <div className="explore-filters">
            <label>
              <span>Location</span>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
              >
                <option value="">All areas</option>
                {areas.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Bedrooms</span>
              <select
                value={beds}
                onChange={(e) => setBeds(e.target.value)}
              >
                <option value="">Any number</option>
                <option value="1">1 bedroom</option>
                <option value="2">2 bedrooms</option>
                <option value="3">3 bedrooms</option>
                <option value="4">4 bedrooms</option>
              </select>
            </label>

            <label className="price-filter">
              <span>
                Maximum price
                <strong>{maxPrice.toLocaleString("en")} EGP</strong>
              </span>
              <input
                type="range"
                min="1000"
                max={priceCeiling}
                step="100"
                value={maxPrice}
                onChange={(e) => setMax(Number(e.target.value))}
              />
              <small>
                1,000 EGP{" "}
                <span>{priceCeiling.toLocaleString("en")} EGP</span>
              </small>
            </label>

            <label>
              <span>Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="default">Default order</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="explore-grid">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div className="property-skeleton" key={item}>
                <div className="skeleton-image" />
                <div className="skeleton-content">
                  <div className="skeleton-line skeleton-title" />
                  <div className="skeleton-line skeleton-short" />
                  <div className="skeleton-line skeleton-price" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="explore-empty">
            <div className="empty-symbol">!</div>
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button className="explore-primary-btn" onClick={fetchApartments}>
              Try again
            </button>
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="results-caption">
              <span>
                Showing <strong>{results.length}</strong> of{" "}
                <strong>{apartments.length}</strong> properties
              </span>
              {hasFilters && (
                <button onClick={reset}>Clear filters ×</button>
              )}
            </div>

            <div className="explore-grid">
              {results.map((apartment, index) => (
                <AptCard
                  key={apartment.id}
                  a={apartment}
                  index={index}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="explore-empty">
            <div className="empty-illustration">
              <Sieve label="An empty sieve" />
            </div>
            <h3>No apartments found</h3>
            <p>
              We couldn't find any properties matching your search.
              Try changing your filters.
            </p>
            <button className="explore-primary-btn" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
