import { useState } from "react";
import { Link } from "react-router-dom";
import { Settle } from "@lucasmarkes/hairline/react";
import { apartments } from "../data/apartments";

export default function AI() {
  const [w, setW] = useState({ price: 40, distance: 30, amenities: 20, safety: 10 });
  const top = [...apartments].sort((p, q) => q.match - p.match).slice(0, 3);
  return (
    <div className="w">
      <div className="cd bn two">
        <div>
          <span className="eyebrow">Demo data — results are static</span>
          <h1 className="h1s wh">AI Smart Housing Assistant</h1>
          <p className="wh">Tell us what matters. We rank the best apartments for you.</p>
        </div>
        <div className="hl-fig ink"><Settle label="Tiles settling into a tree" /></div>
      </div>
      <div className="cd sec">
        <h3>Your priorities</h3>
        {Object.keys(w).map((k) => (
          <label key={k}>{k} <b>{w[k]}%</b>
            <input type="range" value={w[k]} onChange={(e) => setW({ ...w, [k]: +e.target.value })} />
          </label>
        ))}
      </div>
      <div className="cd">
        <h3>Top matches</h3>
        {top.map((a, i) => (
          <Link className="rk" to={`/apartment/${a.id}`} key={a.id}>
            <span className="nm">{i + 1}</span>
            <div className="grow"><b>{a.name}</b><small className="mu db">{a.area} · {a.price.toLocaleString("en")} EGP</small></div>
            <span className="sc">{a.match}%</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
