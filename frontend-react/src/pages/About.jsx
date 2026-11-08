const v = [["Trust", "Verified owners"], ["Clarity", "Transparent scoring"], ["Care", "Student-first"]];
export default function About() {
  return (
    <div className="w">
      <h1>About us</h1>
      <div className="gd"></div>
      <p>KEYS Housing helps students find safe, affordable housing near campus using transparent, smart matching.</p>
      <div className="g3">{v.map(([t, d]) => <div className="cd" key={t}><h3>{t}</h3><span className="mu">{d}</span></div>)}</div>
    </div>
  );
}
