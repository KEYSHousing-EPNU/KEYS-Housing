import { useState } from "react";
import { Sieve } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";
import { apartments } from "../data/apartments";

const areas = [...new Set(apartments.map((a) => a.area))];

export default function Explore() {
  const [area, setArea] = useState("");
  const [max, setMax] = useState(5000);
  const [beds, setBeds] = useState("");
  const [sort, setSort] = useState("score");
  const reset = () => { setArea(""); setMax(5000); setBeds(""); };

  const results = apartments
    .filter((a) => {
      const okArea = area === "" ? true : a.area === area;
      const okBeds = beds === "" ? true : a.beds === Number(beds);
      return okArea && okBeds && a.price <= max;
    })
    .sort((p, q) => (sort === "price" ? p.price - q.price : q.match - p.match));

  return (
    <div className="w">
      <h2>Explore apartments</h2>
      <div className="cd flt">
        <label>Area
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">All</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label>Max price: <b>{max}</b>
          <input type="range" min="1000" max="5000" step="100" value={max} onChange={(e) => setMax(+e.target.value)} />
        </label>
        <label>Bedrooms
          <select value={beds} onChange={(e) => setBeds(e.target.value)}>
            <option value="">Any</option><option>1</option><option>2</option><option>3</option>
          </select>
        </label>
        <label>Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="score">Best match</option><option value="price">Lowest price</option>
          </select>
        </label>
      </div>
      <p className="mu">{results.length} apartments found</p>
      {results.length > 0 ? (
        <div className="g3">{results.map((a) => <AptCard key={a.id} a={a} />)}</div>
      ) : (
        <div className="cd empty">
          <div className="hl-fig on-card fig200"><Sieve label="An empty sieve" /></div>
          <h3>No results</h3>
          <p className="mu">Try widening your filters.</p>
          <button className="b" onClick={reset}>Reset filters</button>
        </div>
      )}
    </div>
  );
}
