import { Link, useParams } from "react-router-dom";
import AptCard from "../components/AptCard";
import { useFav } from "../store";
import { apartments } from "../data/apartments";
import NotFound from "./NotFound";

export default function Details() {
  const { id } = useParams();
  const a = apartments.find((x) => x.id === Number(id));
  const { fav, toggle } = useFav();
  if (!a) return <NotFound />;
  return (
    <div className="w">
      <p><Link to="/explore">← Back to apartments</Link></p>
      <div className="dg">
        <div>
          <div className="im big"></div>
          <h1 className="h1s">{a.name}</h1>
          <p className="mu">{a.area} · 12 min to campus · Metro 4 min</p>
          <div className="g3">
            <div className="cd"><div className="st">{a.beds}</div><span className="mu">Bedroom</span></div>
            <div className="cd"><div className="st">1</div><span className="mu">Bathroom</span></div>
            <div className="cd"><div className="st">32</div><span className="mu">m²</span></div>
          </div>
          <h3 className="mt">About this place</h3>
          <p>Bright, furnished studio near metro and university. Quiet building with 24/7 security.</p>
          <h3>Amenities</h3>
          <div className="g3">{["Wi-Fi", "A/C", "Furnished", "24/7 security", "Elevator", "Laundry"].map((x) => <span className="mu" key={x}>✓ {x}</span>)}</div>
        </div>
        <div className="cd hl">
          <div className="st">{a.price.toLocaleString("en")} <small className="mu">EGP/mo</small></div>
          <div className="row"><span className="mu">Match score</span><b>{a.match}%</b></div>
          <div className="row"><span className="mu">Deposit</span><b>{a.price.toLocaleString("en")}</b></div>
          <div className="row"><span className="mu">Utilities</span><b>Included</b></div>
          <Link className="b blk" to="/contact">Contact owner</Link>
          <button className="b bo blk mt" onClick={() => toggle(a.id)}>{fav.has(a.id) ? "♥ Saved" : "♡ Save"}</button>
        </div>
      </div>
      <div className="sec">
        <h2>Similar apartments</h2>
        <div className="g3">{apartments.filter((x) => x.id !== a.id).slice(0, 3).map((x) => <AptCard key={x.id} a={x} />)}</div>
      </div>
    </div>
  );
}
