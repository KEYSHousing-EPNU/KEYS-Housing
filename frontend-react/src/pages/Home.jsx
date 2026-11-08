
import { useState } from "react";
import { Link } from "react-router-dom";
import { Lockers } from "@lucasmarkes/hairline/react";
import Featured from "../components/Featured";
import HowItWorks from "../components/HowItWorks";

export default function Home() {
  const [search, setSearch] = useState("");

  const exploreLink = search.trim()
    ? `/explore?search=${encodeURIComponent(search.trim())}`
    : "/explore";

  return (
    <>
      <div className="hero">
        <div className="hi">
          <div>
            <span className="eyebrow">Student housing marketplace</span>

            <h1>Find the Right Place. Make the Right Choice.</h1>

            <div className="gd"></div>

            <p>
              Verified apartments, smart matching and clear costs — all in one place.
            </p>

            <div className="sb">
              <input
                type="text"
                placeholder="University or area..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    window.location.href = exploreLink;
                  }
                }}
              />

              <Link className="b" to={exploreLink}>
                Search
              </Link>
            </div>

            <div className="tr">
              <span>✔ Verified owners</span>
              <span>✔ No hidden fees</span>
              <span>✔ Smart scoring</span>
            </div>
          </div>

          <div className="hl-fig">
            <Lockers label="Apartment lockers" />
          </div>
        </div>
      </div>

      <Featured />
      <HowItWorks />
    </>
  );
}
