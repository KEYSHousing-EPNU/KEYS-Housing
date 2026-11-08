import { Link } from "react-router-dom";
import { Basket } from "@lucasmarkes/hairline/react";
import AptCard from "../components/AptCard";
import { useFav } from "../store";
import { apartments } from "../data/apartments";

export default function Favorites() {
  const { fav } = useFav();
  const list = apartments.filter((a) => fav.has(a.id));
  return (
    <div className="w">
      <h2>Favorites</h2>
      {list.length > 0 ? (
        <div className="g3">{list.map((a) => <AptCard key={a.id} a={a} />)}</div>
      ) : (
        <div className="cd empty">
          <div className="hl-fig on-card fig200"><Basket label="An empty basket" /></div>
          <h3>No saved apartments yet</h3>
          <p className="mu">Tap the heart on any apartment to save it.</p>
          <Link className="b" to="/explore">Explore apartments</Link>
        </div>
      )}
    </div>
  );
}
