
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Sieve } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";

export default function Explore() {
  const [searchParams] = useSearchParams();

  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );
  const [area, setArea] = useState("");
  const [max, setMax] = useState(5000);
  const [beds, setBeds] = useState("");
  const [sort, setSort] = useState("score");

  useEffect(() => {
    const fetchApartments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/properties");

        if (!response.ok) {
          throw new Error("Failed to load apartments");
        }

        const data = await response.json();

        const mappedData = data.map((p) => ({
          id: p.property_id,
          name: p.title,
          area:
            p.location?.district ||
            p.location?.city ||
            "Unknown",
          beds: p.bedrooms,
          price: Number(p.monthly_rent),
          match: null,
        }));

        setApartments(mappedData);
      } catch (err) {
        setError("Unable to connect to the server. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchApartments();
  }, []);

  const areas = useMemo(
    () => [...new Set(apartments.map((a) => a.area))],
    [apartments]
  );

  const reset = () => {
    setSearch("");
    setArea("");
    setMax(5000);
    setBeds("");
    setSort("score");
  };

  const results = apartments
    .filter((a) => {
      const keyword = search.trim().toLowerCase();

      const matchesSearch =
        keyword === "" ||
        a.name.toLowerCase().includes(keyword) ||
        a.area.toLowerCase().includes(keyword);

      const matchesArea = area === "" || a.area === area;
      const matchesBeds = beds === "" || a.beds === Number(beds);

      return (
        matchesSearch &&
        matchesArea &&
        matchesBeds &&
        a.price <= max
      );
    })
    .sort((p, q) =>
      sort === "price"
        ? p.price - q.price
        : p.id - q.id
    );

  return (
    <div className="w">
      <h2>Explore apartments</h2>

      <div className="cd flt">
        <label>
          Search
          <input
            type="text"
            placeholder="Apartment name or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <label>
          Area
          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            <option value="">All</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>

        <label>
          Max price: <b>{max}</b>
          <input
            type="range"
            min="1000"
            max="5000"
            step="100"
            value={max}
            onChange={(e) => setMax(Number(e.target.value))}
          />
        </label>

        <label>
          Bedrooms
          <select
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
          >
            <option value="">Any</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        </label>

        <label>
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="score">Default order</option>
            <option value="price">Lowest price</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p className="mu">Loading apartments...</p>
      ) : error ? (
        <div className="cd empty">
          <h3>Something went wrong</h3>
          <p className="mu">{error}</p>
          <button
            className="b"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="mu">{results.length} apartments found</p>

          {results.length > 0 ? (
            <div className="g3">
              {results.map((a) => (
                <AptCard key={a.id} a={a} />
              ))}
            </div>
          ) : (
            <div className="cd empty">
              <div className="hl-fig on-card fig200">
                <Sieve label="An empty sieve" />
              </div>
              <h3>No results</h3>
              <p className="mu">Try changing your search or filters.</p>
              <button className="b" onClick={reset}>
                Reset filters
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
