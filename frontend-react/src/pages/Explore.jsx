import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Sieve } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";
import { toCard } from "../utils";
import { apiFetch } from "../api";
import useCommute from "../useCommute";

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
  const retry = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    let active = true;

    apiFetch("/api/properties")
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Unexpected response from the server.");
        if (active) setApartments(data.map(toCard));
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to connect to the server. Please try again.");
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const tripInfo = useCommute(area);

  const areas = useMemo(() => [...new Set(apartments.map((a) => a.area))], [apartments]);

  // Highest rent in the data, rounded up to the slider step (min 1,000)
  const priceCeiling = useMemo(() => {
    const highest = Math.max(0, ...apartments.map((a) => a.price || 0));
    return Math.max(1000, Math.ceil(highest / 100) * 100);
  }, [apartments]);

  const maxPrice = max ?? priceCeiling;

  const results = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const filtered = apartments.filter(
      (a) =>
        (!keyword || a.name.toLowerCase().includes(keyword) || a.area.toLowerCase().includes(keyword)) &&
        (!area || a.area === area) &&
        (!beds || a.beds === Number(beds)) &&
        a.price <= maxPrice
    );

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

  const hasFilters = search.trim() !== "" || area !== "" || max !== null || beds !== "" || sort !== "default";

  return (
    <div className="explore-page">
    <main className="wrap explore">
      <header className="page-head hero-reveal d1">
        <h1>Explore apartments</h1>
        <p className="mu">
          {loading
            ? "Loading listings..."
            : `${apartments.length} listings in ${areas.length} ${areas.length === 1 ? "area" : "areas"} near East Port Said National University.`}
        </p>
      </header>

      <div className="filters">
        <label className="f-search">
          <span>Search</span>
          <input
            type="search"
            placeholder="Apartment name or area"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <label>
          <span>Area</span>
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Bedrooms</span>
          <select value={beds} onChange={(e) => setBeds(e.target.value)}>
            <option value="">Any</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
          </select>
        </label>

        <label>
          <span>Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="default">Oldest first</option>
            <option value="price-low">Price, low to high</option>
            <option value="price-high">Price, high to low</option>
            <option value="name">Name, A to Z</option>
          </select>
        </label>

        <label className="f-price">
          <span>
            Up to <strong>{maxPrice.toLocaleString("en")} EGP</strong>
          </span>
          <input
            type="range"
            min="1000"
            max={priceCeiling}
            step="100"
            value={maxPrice}
            onChange={(e) => setMax(Number(e.target.value))}
          />
        </label>
      </div>

      {tripInfo && (
        <p className="trip-hint">
          To East Port Said National University from here: about <strong>{tripInfo.cost} EGP</strong> and{" "}
          <strong>{tripInfo.minutes} min</strong>.
        </p>
      )}

      {loading ? (
        <div className="apt-grid" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div className="apt-skeleton" key={n} />
          ))}
        </div>
      ) : error ? (
        <div className="state">
          <h2>We could not load the listings</h2>
          <p className="mu">{error}</p>
          <button className="b" type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : results.length > 0 ? (
        <>
          <div className="results-bar">
            <span>
              {results.length} of {apartments.length} listings
            </span>
            {hasFilters && (
              <button type="button" className="link-btn" onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
          <div className="apt-grid">
            {results.map((a, i) => (
              <AptCard key={a.id} a={a} index={i} />
            ))}
          </div>
        </>
      ) : (
        <div className="state">
          <div className="hl-fig fig200">
            <Sieve label="An empty sieve" />
          </div>
          <h2>No listings match</h2>
          <p className="mu">Try a different area or a higher rent limit.</p>
          <button className="b" type="button" onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
    </main>
    </div>
  );
}
