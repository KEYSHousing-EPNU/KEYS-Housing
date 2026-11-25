import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lockers } from "@lucasmarkes/hairline/react";
import CommuteLine from "../components/CommuteLine";
import Featured from "../components/Featured";

const STEPS = [
  ["Browse", "Filter listings by area, rent and bedrooms."],
  ["Check the trip", "See the fare and time to campus before you commit."],
  ["Message the owner", "Send your request from the listing page."],
];

export default function Home() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const go = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/explore?search=${encodeURIComponent(q)}` : "/explore");
  };

  return (
    <>
      <section className="home-hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-grid">
            <div className="hero-copy">
              <h1 className="hero-reveal d1">Live close to campus.</h1>
              <p className="lead hero-reveal d2">
                Rooms and flats around East Port Said National University, with the
                real fare and travel time from every area.
              </p>

              <form className="home-search hero-reveal d3" onSubmit={go} role="search">
                <input
                  type="search"
                  aria-label="Search by area or name"
                  placeholder="Search by area or name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button className="b b-gold" type="submit">
                  Search
                </button>
              </form>

              <ul className="hero-facts hero-reveal d4">
                <li>Every listing is reviewed by an admin</li>
                <li>Fare and travel time on every listing</li>
              </ul>
            </div>

            <div className="hero-art hero-reveal d2" aria-hidden="true">
              <div className="hero-glow" />
              <div className="hl-fig hero-float">
                <Lockers label="Apartment lockers" />
              </div>
            </div>
          </div>

          <CommuteLine />
        </div>
      </section>

      <Featured />

      <section className="wrap home-steps">
        <h2>How it works</h2>
        <ol>
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap">
        <div className="home-owner">
          <div>
            <h2>Own a property near campus?</h2>
            <p>List it on KEYS Housing. We review every listing before students see it.</p>
            <Link className="b b-light" to="/register">
              Create an owner account
            </Link>
          </div>
          <div className="hl-fig owner-fig hero-float" aria-hidden="true">
            <Lockers label="A bank of lockers" />
          </div>
        </div>
      </section>
    </>
  );
}
