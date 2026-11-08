import AptCard from "./AptCard";
import { apartments } from "../data/apartments";

const stats = [["1,200+", "Verified apartments"], ["8,500+", "Happy students"], ["94%", "Match accuracy"]];

export default function Featured() {
  return (
    <div className="w">
      <div className="g3">
        {stats.map(([n, l]) => <div className="cd" key={l}><div className="st">{n}</div><span className="mu">{l}</span></div>)}
      </div>
      <div className="sec">
        <h2>Featured apartments</h2>
        <div className="g3">{apartments.slice(0, 3).map((a) => <AptCard key={a.id} a={a} />)}</div>
      </div>
    </div>
  );
}
