
import { Link } from "react-router-dom";
import { Hub } from "@lucasmarkes/hairline/react";

const steps = [
  {
    number: "01",
    icon: "⌕",
    title: "Explore Housing",
    description:
      "Browse available student properties and explore different accommodation options.",
    tag: "DISCOVER",
  },
  {
    number: "02",
    icon: "✧",
    title: "Set Your Preferences",
    description:
      "Choose your budget, preferred locations, property type and accommodation needs.",
    tag: "PERSONALIZE",
  },
  {
    number: "03",
    icon: "◎",
    title: "Get AI Recommendations",
    description:
      "Our matching algorithm evaluates available properties and ranks them by compatibility.",
    tag: "SMART MATCHING",
  },
  {
    number: "04",
    icon: "↗",
    title: "Explore & Contact",
    description:
      "Explore routes to your university and contact the property owner directly.",
    tag: "TAKE ACTION",
  },
];

export default function HowItWorks() {
  return (
    <main className="how-page">
      <style>{`
        .how-page {
          --how-bg: #f4f7fb;
          --how-surface: #ffffff;
          --how-surface-2: #f7f9fc;
          --how-text: #18324d;
          --how-heading: #102b4e;
          --how-muted: #7c8da1;
          --how-border: #e5ebf2;
          --how-blue: #24649b;
          --how-gold: #cda34e;

          min-height: 100vh;
          padding: 35px 5% 75px;
          background: var(--how-bg);
          color: var(--how-text);
          font-family: inherit;
          overflow: hidden;
        }

        :root[data-theme="dark"] .how-page {
          --how-bg: #0b1422;
          --how-surface: #121f30;
          --how-surface-2: #18283b;
          --how-text: #dce7f3;
          --how-heading: #f0f5fb;
          --how-muted: #9aabc0;
          --how-border: #2a3b50;
          --how-blue: #69a8e0;
          --how-gold: #d5b36b;
        }

        .how-page *,
        .how-page *::before,
        .how-page *::after {
          box-sizing: border-box;
        }

        .how-container {
          max-width: 1200px;
          margin: auto;
        }

        .how-breadcrumb {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 23px;
          color: var(--how-muted);
          font-size: 12px;
        }

        .how-breadcrumb a {
          color: inherit;
          text-decoration: none;
          transition: color .2s;
        }

        .how-breadcrumb a:hover {
          color: var(--how-blue);
        }

        .how-breadcrumb strong {
          color: var(--how-heading);
        }

        .how-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: grid;
          grid-template-columns: 1.2fr .8fr;
          align-items: center;
          min-height: 340px;
          padding: 48px 58px;
          border-radius: 25px;
          background: linear-gradient(
            115deg,
            #102b4e 0%,
            #174c7e 65%,
            #276d9f 100%
          );
          color: white;
        }

        .how-hero::before,
        .how-hero::after {
          content: "";
          position: absolute;
          z-index: -1;
          border: 1px solid #ffffff20;
          border-radius: 50%;
        }

        .how-hero::before {
          width: 440px;
          height: 440px;
          right: -100px;
          top: -280px;
        }

        .how-hero::after {
          width: 340px;
          height: 340px;
          right: 80px;
          bottom: -270px;
        }

        .how-hero-content {
          position: relative;
          z-index: 2;
          animation: howEnter .7s ease both;
        }

        .how-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 13px;
          border: 1px solid #ffffff35;
          border-radius: 30px;
          background: #ffffff0c;
          color: #f0d69e;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .how-eyebrow span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--how-gold);
          box-shadow: 0 0 12px #d5b36b;
        }

        .how-hero h1 {
          max-width: 600px;
          margin: 22px 0 14px;
          color: #fff;
          font-size: clamp(35px, 4vw, 52px);
          line-height: 1.13;
          letter-spacing: -1.5px;
        }

        .how-hero p {
          max-width: 500px;
          margin: 0;
          color: #d2e0ef;
          font-size: 14px;
          line-height: 1.9;
        }

        .how-hero-art {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 230px;
          animation: howFloat 6s ease-in-out infinite;
        }

        .how-visual {
          position: relative;
          display: grid;
          place-items: center;
          width: 205px;
          height: 205px;
          border: 1px solid #ffffff38;
          border-radius: 50%;
          box-shadow: 0 0 0 24px #ffffff09,
                      0 0 0 50px #ffffff05;
        }

        .how-visual::before {
          content: "";
          position: absolute;
          inset: 23px;
          border: 1px solid #ffffff25;
          border-radius: 50%;
        }

        .how-visual-core {
          display: grid;
          place-items: center;
          width: 100px;
          height: 100px;
          border-radius: 28px;
          background: linear-gradient(145deg, #fff, #dceaf7);
          color: #174c7e;
          font-size: 34px;
          font-weight: 900;
          box-shadow: 0 15px 45px #0003;
          transform: rotate(-7deg);
        }

        .how-orbit-dot {
          position: absolute;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #d5b36b;
          box-shadow: 0 0 15px #d5b36b;
        }

        .how-orbit-dot.one {
          top: 22px;
          right: 42px;
        }

        .how-orbit-dot.two {
          bottom: 27px;
          left: 20px;
          width: 8px;
          height: 8px;
        }

        .how-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 15px;
          margin: 42px 0 22px;
        }

        .how-section-heading h2 {
          margin: 0 0 8px;
          color: var(--how-heading);
          font-size: 23px;
        }

        .how-section-heading p {
          margin: 0;
          color: var(--how-muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .how-step-count {
          color: var(--how-blue);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .how-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .how-step {
          position: relative;
          display: flex;
          gap: 17px;
          min-height: 170px;
          padding: 25px;
          border: 1px solid var(--how-border);
          border-radius: 18px;
          background: var(--how-surface);
          box-shadow: 0 10px 30px rgba(20, 48, 77, .035);
          transition: transform .3s, border-color .3s, box-shadow .3s;
          animation: howEnter .65s ease both;
        }

        .how-step:nth-child(2) {
          animation-delay: .08s;
        }

        .how-step:nth-child(3) {
          animation-delay: .16s;
        }

        .how-step:nth-child(4) {
          animation-delay: .24s;
        }

        .how-step:hover {
          transform: translateY(-5px);
          border-color: var(--how-blue);
          box-shadow: 0 16px 35px rgba(20, 48, 77, .09);
        }

        .how-step-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 52px;
          height: 52px;
          border-radius: 15px;
          background: var(--how-surface-2);
          color: var(--how-blue);
          font-size: 25px;
          transition: transform .3s, background .3s;
        }

        .how-step:hover .how-step-icon {
          transform: rotate(-7deg) scale(1.07);
          background: color-mix(in srgb, var(--how-blue) 12%, var(--how-surface));
        }

        .how-step-content {
          flex: 1;
          min-width: 0;
        }

        .how-step-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 13px;
        }

        .how-step-number {
          color: var(--how-gold);
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .how-step-tag {
          padding: 6px 8px;
          border-radius: 20px;
          background: var(--how-surface-2);
          color: var(--how-blue);
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .5px;
        }

        .how-step h3 {
          margin: 0 0 8px;
          color: var(--how-heading);
          font-size: 15px;
        }

        .how-step p {
          margin: 0;
          color: var(--how-muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .how-smart-section {
          display: grid;
          grid-template-columns: 1fr .9fr;
          align-items: center;
          gap: 35px;
          margin-top: 28px;
          padding: 32px;
          border: 1px solid var(--how-border);
          border-radius: 20px;
          background: var(--how-surface);
          box-shadow: 0 10px 30px rgba(20, 48, 77, .035);
        }

        .how-smart-content h3 {
          margin: 0 0 10px;
          color: var(--how-heading);
          font-size: 20px;
        }

        .how-smart-content p {
          max-width: 440px;
          margin: 0;
          color: var(--how-muted);
          font-size: 12px;
          line-height: 1.9;
        }

        .how-smart-points {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 20px;
        }

        .how-smart-points span {
          padding: 8px 11px;
          border: 1px solid var(--how-border);
          border-radius: 30px;
          background: var(--how-surface-2);
          color: var(--how-blue);
          font-size: 10px;
          font-weight: 700;
        }

        .how-hub {
          display: grid;
          place-items: center;
          min-height: 220px;
          padding: 20px;
          border: 1px solid var(--how-border);
          border-radius: 16px;
          background: var(--how-surface-2);
          color: var(--how-text);
        }

        .how-cta {
          position: relative;
          overflow: hidden;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-top: 25px;
          padding: 28px 32px;
          border-radius: 18px;
          background: linear-gradient(110deg, #102b4e, #24649b);
          color: white;
        }

        .how-cta h3 {
          margin: 0 0 7px;
          color: white;
          font-size: 18px;
        }

        .how-cta p {
          margin: 0;
          color: #d2e0ef;
          font-size: 11px;
          line-height: 1.7;
        }

        .how-cta-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-shrink: 0;
          min-height: 46px;
          padding: 0 20px;
          border-radius: 10px;
          background: white;
          color: #174c7e;
          font-size: 11px;
          font-weight: 900;
          text-decoration: none;
          transition: transform .25s, box-shadow .25s;
        }

        .how-cta-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 25px #0003;
        }

        @keyframes howFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }

        @keyframes howEnter {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media(max-width: 850px) {
          .how-hero {
            grid-template-columns: 1fr .55fr;
            padding: 38px;
          }

          .how-smart-section {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 600px) {
          .how-page {
            padding: 20px 14px 50px;
          }

          .how-hero {
            grid-template-columns: 1fr;
            min-height: 260px;
            padding: 30px 23px;
            border-radius: 19px;
          }

          .how-hero h1 {
            font-size: 35px;
          }

          .how-hero-art {
            display: none;
          }

          .how-grid {
            grid-template-columns: 1fr;
          }

          .how-step {
            min-height: 145px;
            padding: 20px;
          }

          .how-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .how-smart-section {
            padding: 22px 17px;
          }

          .how-cta {
            align-items: flex-start;
            flex-direction: column;
            padding: 25px 21px;
          }

          .how-cta-button {
            width: 100%;
          }
        }

        @media(prefers-reduced-motion: reduce) {
          .how-page *,
          .how-page *::before,
          .how-page *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className="how-container">
        <div className="how-breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <strong>How It Works</strong>
        </div>

        <section className="how-hero">
          <div className="how-hero-content">
            <span className="how-eyebrow">
              <span />
              SIMPLE. SMART. STUDENT-FOCUSED.
            </span>

            <h1>
              Your Journey to
              <br />
              the Right Home.
            </h1>

            <p>
              Finding student accommodation should be simple.
              With KEYS Housing, discover properties, get smart
              recommendations and connect directly with owners.
            </p>
          </div>

          <div className="how-hero-art">
            <div className="how-visual">
              <span className="how-orbit-dot one" />
              <span className="how-orbit-dot two" />
              <div className="how-visual-core">KEYS</div>
            </div>
          </div>
        </section>

        <section>
          <div className="how-section-heading">
            <div>
              <h2>How KEYS Housing Works</h2>
              <p>
                Four simple steps to help you find your next student home.
              </p>
            </div>

            <span className="how-step-count">01 — 04 / YOUR JOURNEY</span>
          </div>

          <div className="how-grid">
            {steps.map((step) => (
              <article className="how-step" key={step.number}>
                <div className="how-step-icon">{step.icon}</div>

                <div className="how-step-content">
                  <div className="how-step-top">
                    <span className="how-step-number">
                      STEP {step.number}
                    </span>
                    <span className="how-step-tag">{step.tag}</span>
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="how-smart-section">
          <div className="how-smart-content">
            <span className="how-eyebrow" style={{ color: "var(--how-blue)", borderColor: "var(--how-border)", background: "var(--how-surface-2)" }}>
              SMARTER DECISIONS
            </span>

            <h3 style={{ marginTop: 16 }}>
              More Than Just a Housing Search
            </h3>

            <p>
              KEYS Housing combines property matching and smart
              route exploration to help students make more informed
              accommodation decisions.
            </p>

            <div className="how-smart-points">
              <span>AI Matching</span>
              <span>Compatibility Score</span>
              <span>BFS & UCS Routing</span>
            </div>
          </div>

          <div className="how-hub">
            <Hub label="Matching hub" />
          </div>
        </section>

        <section className="how-cta">
          <div>
            <h3>Ready to Find Your Student Home?</h3>
            <p>
              Tell us what you need and explore your personalized
              housing recommendations.
            </p>
          </div>

          <Link to="/ai" className="how-cta-button">
            Try AI Assistant
            <span>→</span>
          </Link>
        </section>
      </div>
    </main>
  );
}
