const stats = [
  ["1,200+", "Verified apartments"],
  ["8,500+", "Happy students"],
  ["94%", "Match accuracy"],
];

const apartments = [
  { name: "Nile View Studio", area: "Dokki", beds: 1, price: 2800, match: 94 },
  { name: "Campus Edge 2BR", area: "Maadi", beds: 2, price: 3500, match: 88 },
  { name: "Green Court Room", area: "Nasr City", beds: 1, price: 1800, match: 81 },
];

export default function Featured() {
  return (
    <div className="w">
      <div className="g3">
        {stats.map(([n, l]) => (
          <div className="cd" key={l}>
            <div className="st">{n}</div>
            <span className="mu">{l}</span>
          </div>
        ))}
      </div>

      <div className="sec">
        <h2>Featured apartments</h2>
        <div className="g3">
          {apartments.map((a) => (
            <a className="card" href="#" key={a.name}>
              <div className="im">
                <span className="bg">{a.match}% match</span>
              </div>
              <div className="bd">
                <b>{a.name}</b>
                <small>{a.area} · {a.beds} bed</small>
                <div className="row">
                  <span className="pr">{a.price.toLocaleString("en")} EGP/mo</span>
                  <span className="tag">✓ Verified</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}