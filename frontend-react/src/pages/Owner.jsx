import { Plot } from "@lucasmarkes/hairline/react";
import { apartments } from "../data/apartments";

const stats = [["5", "Listings"], ["2", "New requests"], ["340", "Views"]];

export default function Owner() {
  return (
    <div className="w">
      <h2>Owner dashboard</h2>
      <div className="two">
        <div className="g3 one">{stats.map(([n, l]) => <div className="cd" key={l}><div className="st">{n}</div><span className="mu">{l}</span></div>)}</div>
        <div className="hl-fig"><Plot label="Views chart" /></div>
      </div>
      <div className="cd sec tw">
        <table>
          <thead><tr><th>Apartment</th><th>Price</th><th>Match</th></tr></thead>
          <tbody>{apartments.slice(0, 4).map((a) => <tr key={a.id}><td>{a.name}</td><td>{a.price.toLocaleString("en")}</td><td>{a.match}%</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
