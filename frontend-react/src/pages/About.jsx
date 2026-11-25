import { Settle } from "@lucasmarkes/hairline/react";
import { Link } from "react-router-dom";

const values = [
  {
    number: "01",
    title: "Trust",
    description: "Building confidence through clear property information and verified owner details.",
    icon: "✓",
  },
  {
    number: "02",
    title: "Clarity",
    description: "Transparent compatibility scores help students understand why a property matches their needs.",
    icon: "◎",
  },
  {
    number: "03",
    title: "Care",
    description: "Putting students first by making the housing search easier and more organized.",
    icon: "♡",
  },
];

export default function About() {
  return (
    <main className="about-page">
      <section className="about-hero">

        <h1>
          More than finding a place.
          <span> Finding the right place.</span>
        </h1>

        <p>
          KEYS Housing helps university students discover suitable housing
          through smart matching, clear information, and a student-focused
          experience.
        </p>

        <div className="about-actions">
          <Link to="/ai" className="about-primary-btn">
            Explore Smart Matching <span>→</span>
          </Link>

          <Link to="/how" className="about-secondary-btn">
            How It Works
          </Link>
        </div>

        <div className="about-visual">
          <div className="about-visual-content">
            <h2>
              Making student housing
              <br />
              decisions simpler.
            </h2>
            <p>
              Search smarter. Compare clearly. Choose confidently.
            </p>
          </div>

          <div className="about-decoration about-decoration-one" />
          <div className="about-decoration about-decoration-two" />
          <div className="about-key-icon">K</div>
        </div>
      </section>

      <section className="about-mission">
        <div className="about-section-heading">
          <h2>Housing search should be easier.</h2>
        </div>

        <p>
          Finding student accommodation can be confusing. Students need to
          consider rent, location, room capacity, facilities, and distance
          from university. KEYS Housing brings these details together in one
          platform to help students make more informed decisions.
        </p>
      </section>

      <section className="about-mission">
        <div className="about-section-heading">
          <h2>Built for East Port Said National University</h2>
        </div>

        <p>
          KEYS Housing serves the students of East Port Said National
          University. We list housing in Port Said (Al-Sharq and Al-Arab
          districts) and in Romana, Balouza, Al-Shohada and Qantara, so you can
          compare rent, capacity and distance from the university in one place.
        </p>

        <div className="hl-fig fig200 about-fig">
          <Settle label="Areas connecting into one network" />
        </div>
      </section>

      <section className="about-values">
        <div className="about-section-heading">
          <h2>Our core values</h2>
          <p>Three principles behind the KEYS Housing experience.</p>
        </div>

        <div className="about-values-grid">
          {values.map((item) => (
            <article className="about-value-card" key={item.title}>
              <div className="about-value-top">
                <span className="about-value-number">{item.number}</span>
                <span className="about-value-icon">{item.icon}</span>
              </div>

              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-cta">
        <div>
          <h2>Find a place that fits your needs.</h2>
          <p>
            Explore housing options and discover which properties match
            your preferences.
          </p>
        </div>

        <Link to="/ai" className="about-primary-btn">
          Get Started <span>→</span>
        </Link>
      </section>

      <style>{`
        .about-page {
          --about-bg: #f5f8fc;
          --about-card: #ffffff;
          --about-text: #142d4e;
          --about-muted: #718096;
          --about-border: #e3eaf2;
          --about-blue: #2875c7;
          --about-gold: #d5ad58;
          color: var(--about-text);
          padding: 48px 6% 75px;
          min-height: 100vh;
          background: var(--about-bg);
          overflow: hidden;
        }

        :root[data-theme="dark"] .about-page {
          --about-bg: #101b2a;
          --about-card: #18283b;
          --about-text: #edf4fc;
          --about-muted: #a5b5c9;
          --about-border: #2b4058;
          --about-blue: #6ba9ec;
          --about-gold: #dfbb70;
        }

        .about-hero,
        .about-mission,
        .about-values,
        .about-cta {
          max-width: 1120px;
          margin: 0 auto;
        }

        .about-eyebrow {
          display: inline-block;
          color: var(--about-blue);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
          margin-bottom: 17px;
        }

        .about-hero > h1 {
          max-width: 780px;
          font-size: clamp(36px, 5vw, 64px);
          line-height: 1.12;
          letter-spacing: -2px;
          font-weight: 850;
          margin: 0 0 20px;
          color: var(--about-text);
        }

        .about-hero > h1 span {
          display: block;
          color: var(--about-blue);
        }

        .about-hero > p {
          max-width: 650px;
          color: var(--about-muted);
          font-size: 16px;
          line-height: 1.9;
          margin: 0;
        }

        .about-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 13px;
          margin-top: 27px;
        }

        .about-primary-btn,
        .about-secondary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: 48px;
          padding: 0 21px;
          border-radius: 12px;
          text-decoration: none;
          font-size: 13px;
          font-weight: 800;
          transition: .25s ease;
        }

        .about-primary-btn {
          background: #173b65;
          color: white;
          border: 1px solid #173b65;
          box-shadow: 0 8px 20px rgba(23, 59, 101, .14);
        }

        .about-primary-btn:hover {
          background: #245b91;
          transform: translateY(-3px);
        }

        .about-primary-btn span {
          color: #e3bd6d;
          font-size: 19px;
        }

        .about-secondary-btn {
          background: var(--about-card);
          color: var(--about-text);
          border: 1px solid var(--about-border);
        }

        .about-secondary-btn:hover {
          border-color: var(--about-blue);
          transform: translateY(-3px);
        }

        .about-visual {
          position: relative;
          min-height: 260px;
          margin-top: 55px;
          padding: 45px;
          border-radius: 25px;
          overflow: hidden;
          display: flex;
          align-items: center;
          background: linear-gradient(120deg, #102b4b, #1d5688);
          box-shadow: 0 18px 45px rgba(20, 55, 91, .15);
        }

        .about-visual-content {
          position: relative;
          z-index: 2;
        }

        .about-visual-label {
          color: #e3bd6d;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .about-visual h2 {
          color: white;
          font-size: clamp(25px, 4vw, 39px);
          line-height: 1.3;
          margin: 15px 0 10px;
        }

        .about-visual p {
          color: #d3e2f1;
          font-size: 14px;
          margin: 0;
        }

        .about-key-icon {
          position: absolute;
          right: 12%;
          top: 50%;
          transform: translateY(-50%) rotate(-15deg);
          width: 175px;
          height: 175px;
          border: 2px solid rgba(255,255,255,.15);
          border-radius: 50%;
          display: grid;
          place-items: center;
          color: rgba(255,255,255,.12);
          font-size: 130px;
          font-weight: 900;
        }

        .about-decoration {
          position: absolute;
          border: 1px solid rgba(255,255,255,.09);
          border-radius: 50%;
        }

        .about-decoration-one {
          width: 350px;
          height: 350px;
          right: -80px;
          top: -180px;
        }

        .about-decoration-two {
          width: 280px;
          height: 280px;
          right: 80px;
          bottom: -220px;
        }

        .about-mission {
          display: grid;
          grid-template-columns: 1fr 1.2fr;
          gap: 55px;
          align-items: center;
          padding: 90px 0;
          border-bottom: 1px solid var(--about-border);
        }

        .about-section-heading h2 {
          color: var(--about-text);
          font-size: clamp(25px, 3vw, 36px);
          line-height: 1.3;
          margin: 0;
          font-weight: 850;
        }

        .about-mission > p {
          color: var(--about-muted);
          font-size: 15px;
          line-height: 2;
          margin: 0;
        }

        .about-values {
          padding: 75px 0 85px;
        }

        .about-values .about-section-heading {
          text-align: center;
          margin-bottom: 35px;
        }

        .about-values .about-section-heading > p {
          color: var(--about-muted);
          font-size: 14px;
          margin-top: 12px;
        }

        .about-values-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }

        .about-value-card {
          padding: 27px;
          min-height: 190px;
          background: var(--about-card);
          border: 1px solid var(--about-border);
          border-radius: 18px;
          transition: .25s ease;
        }

        .about-value-card:hover {
          transform: translateY(-6px);
          border-color: var(--about-blue);
          box-shadow: 0 14px 30px rgba(25, 66, 105, .08);
        }

        .about-value-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 25px;
        }

        .about-value-number {
          color: var(--about-blue);
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .about-value-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: rgba(213, 173, 88, .13);
          color: var(--about-gold);
          font-size: 22px;
        }

        .about-value-card h3 {
          color: var(--about-text);
          font-size: 19px;
          margin: 0 0 10px;
        }

        .about-value-card p {
          color: var(--about-muted);
          font-size: 13px;
          line-height: 1.8;
          margin: 0;
        }

        .about-cta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          padding: 35px;
          border: 1px solid var(--about-border);
          border-radius: 20px;
          background: var(--about-card);
        }

        .about-cta h2 {
          color: var(--about-text);
          font-size: 25px;
          margin: 0 0 9px;
        }

        .about-cta p {
          color: var(--about-muted);
          font-size: 13px;
          line-height: 1.7;
          margin: 0;
        }

        @media (max-width: 750px) {
          .about-page {
            padding: 35px 5% 55px;
          }

          .about-visual {
            min-height: 230px;
            padding: 28px;
          }

          .about-key-icon {
            right: -35px;
            opacity: .65;
          }

          .about-mission {
            grid-template-columns: 1fr;
            gap: 20px;
            padding: 60px 0;
          }

          .about-values-grid {
            grid-template-columns: 1fr;
          }

          .about-cta {
            align-items: flex-start;
            flex-direction: column;
            padding: 27px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .about-page * {
            transition: none !important;
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}