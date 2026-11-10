
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lockers } from "@lucasmarkes/hairline/react";
import Featured from "../components/Featured";
import HowItWorks from "../components/HowItWorks";

export default function Home() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const exploreLink = search.trim()
    ? `/explore?search=${encodeURIComponent(search.trim())}`
    : "/explore";

  return (
    <>
      <div className="hero">
        <div className="hi">
          <div className="hero-content">
            <span className="eyebrow hero-reveal delay-1">
              Student housing marketplace
            </span>

            <h1 className="hero-reveal delay-2">
              Find the Right Place. Make the Right Choice.
            </h1>

            <div className="gd hero-reveal delay-3"></div>

            <p className="hero-reveal delay-3">
              Verified apartments, smart matching and clear costs — all in one place.
            </p>

            <div className="sb hero-reveal delay-4">
              <input
                type="text"
                placeholder="University or area..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    navigate(exploreLink);
                  }
                }}
              />

              <Link className="b" to={exploreLink}>
                Search
              </Link>
            </div>

            <div className="tr hero-reveal delay-5">
              <span>✔ Verified owners</span>
              <span>✔ No hidden fees</span>
              <span>✔ Smart scoring</span>
            </div>
          </div>

          <div className="hl-fig hero-visual">
            <div className="visual-glow"></div>
            <div className="locker-animation">
              <Lockers label="Apartment lockers" />
            </div>
          </div>
        </div>
      </div>

      <Featured />
      <HowItWorks />
    </>
  );
}
