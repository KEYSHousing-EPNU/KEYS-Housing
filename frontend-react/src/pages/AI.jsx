
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, imageUrl } from "../api";
import RoutePlanner from "../components/RoutePlanner";
import ChatAssistant from "../components/ChatAssistant";

const locations = [
  "حي الشرق",
  "حي العرب",
  "رمانة",
  "القنطرة",
  "بالوظة",
  "الشهداء",
];

// Below this score a property is not a real match for the student.
const MIN_MATCH_SCORE = 50;

const TOP_N = 5;

const BREAKDOWN_LABELS = {
  budget: "Budget",
  property_type: "Type",
  bedrooms: "Bedrooms",
  furnished: "Furnishing",
  location: "Location",
};

// Number that counts up to its value (skipped for reduced-motion users).
function CountUp({ value, duration = 900 }) {
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [n, setN] = useState(0);

  useEffect(() => {
    if (reduce) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduce]);

  return <>{reduce ? value : n}</>;
}

function ResultPhoto({ src, title }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <div className="ai-thumb ai-thumb-empty">⌂</div>;
  return (
    <img
      className="ai-thumb"
      src={imageUrl(src)}
      alt={title}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}

const initialForm = {
  minBudget: "1500",
  maxBudget: "3000",
  locations: ["حي الشرق"],
  propertyType: "Apartment",
  minBedrooms: "2",
  furnishing: "Furnished",
};

export default function AI() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSubmitted(false);
    setError("");
  };

  const toggleLocation = (location) => {
    setForm((prev) => ({
      ...prev,
      locations: prev.locations.includes(location)
        ? prev.locations.filter((x) => x !== location)
        : [...prev.locations, location],
    }));

    setSubmitted(false);
    setError("");
  };



  const handleSubmit = async (e) => {
    e.preventDefault();

    const minBudget = Number(form.minBudget);
    const maxBudget = Number(form.maxBudget);

    if (
      !Number.isFinite(minBudget) ||
      !Number.isFinite(maxBudget) ||
      minBudget < 0 ||
      maxBudget < minBudget
    ) {
      setError("Please enter a valid budget range.");
      return;
    }

    setLoading(true);
    setError("");
    setSubmitted(false);
    setResults([]);

    const payload = {
      min_budget: minBudget,
      max_budget: maxBudget,
      locations: form.locations,
      property_type: form.propertyType,
      min_bedrooms: Number(form.minBedrooms),
      furnishing: form.furnishing,
    };

    try {
      const data = await apiFetch("/api/ai/recommendations", {
        method: "POST",
        body: payload,
      });

      const all = Array.isArray(data?.recommendations)
        ? data.recommendations
        : [];
      setResults(all.filter((r) => r.compatibility_score >= MIN_MATCH_SCORE));
      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="ai-page">
      <style>{`
        .ai-page {
          --bg: #f4f7fb;
          --surface: #ffffff;
          --surface-2: #f7f9fc;
          --surface-3: #edf3f9;
          --text: #18324d;
          --heading: #102b4e;
          --muted: #7c8da1;
          --border: #e5ebf2;
          --blue: #24649b;
          --blue-strong: #174c7e;
          --gold: #cda34e;
          --success: #28835e;
          --shadow: 0 12px 35px rgba(20,48,77,.055);

          min-height: 100vh;
          padding: 32px 5% 75px;
          background: var(--bg);
          color: var(--text);
          transition: background .3s, color .3s;
          font-family: inherit;
        }

        :root[data-theme="dark"] .ai-page {
          --bg: #0b1422;
          --surface: #121f30;
          --surface-2: #18283b;
          --surface-3: #20344a;
          --text: #dce7f3;
          --heading: #f0f5fb;
          --muted: #9aabc0;
          --border: #2a3b50;
          --blue: #69a8e0;
          --blue-strong: #347bb5;
          --gold: #d5b36b;
          --success: #63c79a;
          --shadow: 0 12px 35px rgba(0,0,0,.18);
        }

        .ai-page * {
          box-sizing: border-box;
        }

        .ai-container {
          max-width: 1250px;
          margin: auto;
        }

        .ai-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .ai-breadcrumb {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--muted);
          font-size: 12px;
        }

        .ai-breadcrumb strong {
          color: var(--heading);
        }
        .ai-hero {
          position: relative;
          overflow: hidden;
          display: grid;
          grid-template-columns: 1.2fr .8fr;
          align-items: center;
          min-height: 290px;
          padding: 45px 55px;
          border: 1px solid #ffffff12;
          border-radius: 25px;
          background: linear-gradient(115deg,#102b4e 0%,#174c7e 62%,#276d9f 100%);
          color: white;
          isolation: isolate;
        }

        .ai-hero::before,
        .ai-hero::after {
          content: "";
          position: absolute;
          z-index: -1;
          border: 1px solid #ffffff19;
          border-radius: 50%;
        }

        .ai-hero::before {
          width: 430px;
          height: 430px;
          right: -110px;
          top: -260px;
        }

        .ai-hero::after {
          width: 320px;
          height: 320px;
          right: 40px;
          bottom: -240px;
        }

        .ai-hero-content {
          position: relative;
          z-index: 2;
        }

        .ai-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 8px 13px;
          border: 1px solid #ffffff30;
          border-radius: 30px;
          background: #ffffff0c;
          color: #f0d69e;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .ai-eyebrow span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 12px #d5b36b;
        }

        .ai-hero h1 {
          max-width: 570px;
          margin: 21px 0 13px;
          color: #fff;
          font-size: clamp(34px,4vw,49px);
          line-height: 1.13;
          letter-spacing: -1.4px;
        }

        .ai-hero p {
          max-width: 490px;
          margin: 0;
          color: #d2e0ef;
          font-size: 14px;
          line-height: 1.9;
        }

        .ai-hero-art {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 1;
        }

        .ai-orbit {
          position: relative;
          display: grid;
          place-items: center;
          width: 205px;
          height: 205px;
          border: 1px solid #ffffff35;
          border-radius: 50%;
          box-shadow: 0 0 0 25px #ffffff09,
                      0 0 0 55px #ffffff05;
          animation: aiFloat 6s ease-in-out infinite;
        }

        .ai-orbit::before {
          content: "";
          position: absolute;
          inset: 22px;
          border: 1px solid #ffffff22;
          border-radius: 50%;
        }

        .ai-orbit-core {
          display: grid;
          place-items: center;
          width: 95px;
          height: 95px;
          border-radius: 27px;
          background: linear-gradient(145deg,#fff,#dceaf7);
          color: #174c7e;
          font-size: 36px;
          font-weight: 900;
          box-shadow: 0 15px 45px #0003;
          transform: rotate(-7deg);
        }

        .ai-orbit-dot {
          position: absolute;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #d5b36b;
          box-shadow: 0 0 16px #d5b36b;
        }

        .ai-orbit-dot.one { top: 24px; right: 38px; }
        .ai-orbit-dot.two { bottom: 27px; left: 18px; width: 8px; height: 8px; }
        .ai-orbit-dot.three { top: 90px; left: -5px; width: 7px; height: 7px; }

        @keyframes aiFloat {
          0%,100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }

        .ai-intro {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 15px;
          margin: 32px 0 17px;
        }

        .ai-intro h2 {
          margin: 0 0 6px;
          color: var(--heading);
          font-size: 21px;
        }

        .ai-intro p {
          margin: 0;
          color: var(--muted);
          font-size: 12px;
        }

        .ai-layout {
          display: grid;
          grid-template-columns: minmax(0,1.08fr) minmax(0,.92fr);
          gap: 22px;
          align-items: start;
        }

        .ai-panel {
          min-width: 0;
          padding: 27px;
          border: 1px solid var(--border);
          border-radius: 20px;
          background: var(--surface);
          box-shadow: var(--shadow);
          transition: background .3s, border-color .3s;
        }

        .ai-panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 20px;
          margin-bottom: 22px;
          border-bottom: 1px solid var(--border);
        }

        .ai-panel-heading h3 {
          margin: 0 0 6px;
          color: var(--heading);
          font-size: 17px;
        }

        .ai-panel-heading p {
          margin: 0;
          color: var(--muted);
          font-size: 11px;
        }

        .ai-panel-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: var(--surface-3);
          color: var(--blue);
          font-size: 20px;
        }

        .ai-field {
          margin-bottom: 23px;
        }

        .ai-label-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }

        .ai-label {
          color: var(--heading);
          font-size: 12px;
          font-weight: 800;
        }

        .ai-field-hint {
          color: var(--muted);
          font-size: 10px;
        }

        .ai-budget-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .ai-input-wrap {
          position: relative;
        }

        .ai-input-wrap small {
          position: absolute;
          top: 50%;
          right: 13px;
          transform: translateY(-50%);
          color: var(--muted);
          font-size: 10px;
          pointer-events: none;
        }

        .ai-input,
        .ai-select {
          width: 100%;
          height: 47px;
          padding: 0 13px;
          border: 1px solid var(--border);
          border-radius: 10px;
          outline: none;
          background: var(--surface-2);
          color: var(--text);
          font: inherit;
          font-size: 12px;
          transition: .2s;
        }

        .ai-input-wrap .ai-input {
          padding-right: 52px;
        }

        .ai-input:focus,
        .ai-select:focus {
          border-color: var(--blue);
          box-shadow: 0 0 0 3px color-mix(in srgb,var(--blue) 13%,transparent);
        }

        .ai-input::placeholder {
          color: var(--muted);
        }

        .ai-locations {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 9px;
        }

        .ai-location {
          display: flex;
          align-items: center;
          gap: 7px;
          min-height: 43px;
          padding: 9px;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: var(--surface-2);
          color: var(--text);
          font-size: 11px;
          cursor: pointer;
          transition: .2s;
        }

        .ai-location:hover {
          border-color: var(--blue);
        }

        .ai-location.active {
          border-color: var(--blue);
          background: color-mix(in srgb,var(--blue) 11%,var(--surface));
          color: var(--heading);
          font-weight: 800;
        }

        .ai-location input {
          width: 14px;
          height: 14px;
          margin: 0;
          accent-color: var(--blue-strong);
        }

        .ai-choices {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 10px;
        }

        .ai-choice {
          display: flex;
          align-items: center;
          gap: 10px;
          min-height: 58px;
          padding: 11px 13px;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--surface-2);
          color: var(--text);
          text-align: left;
          cursor: pointer;
          transition: .2s;
        }

        .ai-choice:hover {
          border-color: var(--blue);
        }

        .ai-choice.active {
          border-color: var(--blue);
          background: color-mix(in srgb,var(--blue) 10%,var(--surface));
          color: var(--heading);
        }

        .ai-choice-icon {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          flex-shrink: 0;
          border-radius: 9px;
          background: var(--surface-3);
          color: var(--blue);
          font-size: 16px;
        }

        .ai-choice strong {
          display: block;
          font-size: 11px;
        }

        .ai-choice small {
          display: block;
          margin-top: 4px;
          color: var(--muted);
          font-size: 9px;
        }

        .ai-submit {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 51px;
          margin-top: 7px;
          border: 0;
          border-radius: 11px;
          background: linear-gradient(110deg,#102b4e,#24649b);
          color: white;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: .25s;
        }

        .ai-submit:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 22px #174c7e30;
        }

        .ai-submit:disabled {
          opacity: .5;
          cursor: not-allowed;
          transform: none;
        }

        .ai-form-note {
          display: flex;
          gap: 8px;
          align-items: flex-start;
          margin: 13px 0 0;
          color: var(--muted);
          font-size: 10px;
          line-height: 1.7;
        }

        .ai-results-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 19px;
        }

        .ai-results-top h3 {
          margin: 0 0 6px;
          color: var(--heading);
          font-size: 17px;
        }

        .ai-results-top p {
          margin: 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.6;
        }

        .ai-state {
          padding: 7px 10px;
          border-radius: 20px;
          background: var(--surface-3);
          color: var(--blue);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .5px;
          white-space: nowrap;
        }

        .ai-empty {
          display: flex;
          min-height: 390px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 25px;
        }

        .ai-empty-icon {
          display: grid;
          place-items: center;
          width: 76px;
          height: 76px;
          margin-bottom: 18px;
          border: 1px solid var(--border);
          border-radius: 23px;
          background: var(--surface-2);
          color: var(--blue);
          font-size: 30px;
        }

        .ai-empty h4 {
          margin: 0 0 9px;
          color: var(--heading);
          font-size: 15px;
        }

        .ai-empty p {
          max-width: 260px;
          margin: 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.8;
        }

        .ai-result {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 15px 12px;
          margin-bottom: 11px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface-2);
          color: var(--text);
          text-decoration: none;
          transition: .22s;
        }

        .ai-result:hover {
          border-color: var(--blue);
          transform: translateY(-2px);
        }

        .ai-rank {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 32px;
          height: 32px;
          border-radius: 9px;
          background: var(--surface-3);
          color: var(--blue);
          font-size: 11px;
          font-weight: 900;
        }

        .ai-result-info {
          flex: 1;
          min-width: 0;
        }

        .ai-result-info h4 {
          overflow: hidden;
          margin: 0 0 6px;
          color: var(--heading);
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ai-result-info p {
          margin: 0;
          color: var(--muted);
          font-size: 10px;
        }

        .ai-result-price {
          margin-top: 8px;
          color: var(--blue);
          font-size: 11px;
          font-weight: 800;
        }

        .ai-match {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 53px;
          height: 53px;
          border: 3px solid color-mix(in srgb,var(--success) 25%,var(--border));
          border-right-color: var(--success);
          border-radius: 50%;
          color: var(--success);
          font-size: 11px;
          font-weight: 900;
        }

        .ai-preview-note {
          margin: 15px 0 0;
          padding: 11px;
          border-radius: 9px;
          background: var(--surface-2);
          color: var(--muted);
          font-size: 10px;
          line-height: 1.7;
        }

        .ai-route {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-top: 24px;
          padding: 23px 26px;
          border: 1px solid var(--border);
          border-radius: 17px;
          background: var(--surface);
          box-shadow: var(--shadow);
        }

        .ai-route-content {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .ai-route-icon {
          display: grid;
          place-items: center;
          flex-shrink: 0;
          width: 46px;
          height: 46px;
          border-radius: 13px;
          background: var(--surface-3);
          color: var(--blue);
          font-size: 21px;
        }

        .ai-route h3 {
          margin: 0 0 6px;
          color: var(--heading);
          font-size: 14px;
        }

        .ai-route p {
          margin: 0;
          color: var(--muted);
          font-size: 11px;
          line-height: 1.7;
        }

        .ai-route-tag {
          color: var(--blue);
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        @media(max-width:950px) {
          .ai-layout {
            grid-template-columns: 1fr;
          }
          .ai-hero {
            grid-template-columns: 1fr .55fr;
            padding: 38px;
          }
        }

        @media(max-width:600px) {
          .ai-page {
            padding: 20px 14px 50px;
          }
          .ai-hero {
            grid-template-columns: 1fr;
            min-height: 250px;
            padding: 29px 23px;
            border-radius: 19px;
          }
          .ai-hero h1 {
            font-size: 34px;
          }
          .ai-hero-art {
            display: none;
          }
          .ai-topbar {
            align-items: center;
          }
          .ai-breadcrumb {
            font-size: 10px;
          }
          .ai-theme-toggle {
            padding: 9px 11px;
            font-size: 10px;
          }
          .ai-panel {
            padding: 20px 15px;
          }
          .ai-locations {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }
          .ai-intro {
            align-items: flex-start;
            flex-direction: column;
          }
          .ai-route {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media(prefers-reduced-motion:reduce) {
          .ai-orbit {
            animation: none;
          }
          .ai-page *,
          .ai-page *::before,
          .ai-page *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
        }

        /* ---------- result cards with photo, chips and bars ---------- */
        .ai-result {
          align-items: stretch;
          animation: aiRise .55s cubic-bezier(.2,.8,.2,1) both;
          animation-delay: calc(var(--i, 0) * 110ms);
        }
        .ai-result:first-child {
          border-color: color-mix(in srgb,var(--gold) 55%,var(--border));
          box-shadow: 0 8px 26px color-mix(in srgb,var(--gold) 14%,transparent);
        }
        .ai-thumb {
          width: 96px;
          min-height: 96px;
          flex-shrink: 0;
          align-self: stretch;
          border-radius: 10px;
          object-fit: cover;
          background: var(--surface-3);
          transition: transform .5s ease;
        }
        .ai-result:hover .ai-thumb { transform: scale(1.04); }
        .ai-thumb-empty {
          display: grid;
          place-items: center;
          color: var(--blue);
          font-size: 30px;
          background: linear-gradient(140deg,var(--surface-3),var(--surface-2));
        }
        .ai-result-main { flex: 1; min-width: 0; }
        .ai-result-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }
        .ai-rank-tag {
          display: block;
          margin-bottom: 4px;
          color: var(--gold);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .6px;
        }
        .ai-match {
          position: relative;
          width: 56px;
          height: 56px;
          border: 0;
          background: conic-gradient(var(--success) var(--pct,0%), var(--surface-3) 0);
          animation: aiRing .9s ease both;
        }
        .ai-match::before {
          content: "";
          position: absolute;
          inset: 5px;
          border-radius: 50%;
          background: var(--surface-2);
        }
        .ai-match span { position: relative; }
        .ai-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin-top: 10px;
        }
        .ai-chip {
          padding: 3px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 700;
          white-space: nowrap;
        }
        .ai-chip.ok {
          background: color-mix(in srgb,var(--success) 13%,transparent);
          color: var(--success);
        }
        .ai-chip.no {
          background: color-mix(in srgb,#c0453a 11%,transparent);
          color: #c0453a;
        }
        :root[data-theme="dark"] .ai-chip.no { color: #ee8479; }
        .ai-bars {
          display: grid;
          grid-template-columns: repeat(auto-fit,minmax(110px,1fr));
          gap: 5px 14px;
          margin-top: 11px;
        }
        .ai-bar span {
          display: block;
          margin-bottom: 3px;
          color: var(--muted);
          font-size: 9px;
        }
        .ai-bar i {
          display: block;
          height: 4px;
          overflow: hidden;
          border-radius: 4px;
          background: var(--surface-3);
        }
        .ai-bar b {
          display: block;
          height: 100%;
          border-radius: 4px;
          background: linear-gradient(90deg,var(--blue),var(--success));
          transform-origin: left;
          animation: aiGrow .9s cubic-bezier(.2,.8,.2,1) both;
          animation-delay: .25s;
        }

        /* ---------- loading ---------- */
        .ai-loading { text-align: center; padding: 6px 0 0; }
        .ai-loading h4 { margin: 14px 0 6px; color: var(--heading); font-size: 15px; }
        .ai-loading > p { margin: 0 0 18px; color: var(--muted); font-size: 11px; }
        .ai-scan {
          display: flex;
          justify-content: center;
          gap: 7px;
        }
        .ai-scan span {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          background: var(--blue);
          animation: aiBounce 1s ease-in-out infinite;
        }
        .ai-scan span:nth-child(2) { animation-delay: .15s; background: var(--gold); }
        .ai-scan span:nth-child(3) { animation-delay: .3s; }
        .ai-skel {
          display: flex;
          gap: 12px;
          padding: 13px;
          margin-bottom: 10px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface-2);
          animation: aiRise .5s ease both;
          animation-delay: calc(var(--i) * 90ms);
        }
        .ai-skel-img, .ai-skel-lines i {
          background: linear-gradient(100deg,var(--surface-3) 30%,var(--surface) 50%,var(--surface-3) 70%);
          background-size: 200% 100%;
          animation: aiShimmer 1.3s linear infinite;
        }
        .ai-skel-img { width: 80px; height: 72px; border-radius: 10px; }
        .ai-skel-lines { flex: 1; display: grid; gap: 9px; align-content: center; }
        .ai-skel-lines i { display: block; height: 9px; border-radius: 6px; }
        .ai-skel-lines i:nth-child(1) { width: 70%; }
        .ai-skel-lines i:nth-child(2) { width: 45%; }
        .ai-skel-lines i:nth-child(3) { width: 30%; }

        /* ---------- entrance / hover polish ---------- */
        .ai-hero { animation: aiRise .7s cubic-bezier(.2,.8,.2,1) both; }
        .ai-hero-content > * { animation: aiRise .7s cubic-bezier(.2,.8,.2,1) both; }
        .ai-hero-content > *:nth-child(2) { animation-delay: .1s; }
        .ai-hero-content > *:nth-child(3) { animation-delay: .2s; }
        .ai-panel { animation: aiRise .65s cubic-bezier(.2,.8,.2,1) .15s both; }
        .ai-layout > .ai-panel:last-child { animation-delay: .27s; }
        .ai-orbit-dot.one { animation: aiPulse 2.4s ease-in-out infinite; }
        .ai-orbit-dot.two { animation: aiPulse 2.4s ease-in-out .8s infinite; }
        .ai-orbit-dot.three { animation: aiPulse 2.4s ease-in-out 1.6s infinite; }
        .ai-orbit-core { animation: aiTilt 6s ease-in-out infinite; }
        .ai-empty-icon { animation: aiFloat 5s ease-in-out infinite; }
        .ai-choice:active, .ai-location:active { transform: scale(.97); }
        .ai-submit { position: relative; overflow: hidden; }
        .ai-submit::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(105deg,transparent 35%,#ffffff30 50%,transparent 65%);
          transform: translateX(-120%);
        }
        .ai-submit:not(:disabled):hover::after { transition: transform .8s ease; transform: translateX(120%); }

        @keyframes aiRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes aiGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes aiRing { from { opacity: 0; transform: scale(.7) rotate(-90deg); } to { opacity: 1; transform: none; } }
        @keyframes aiBounce { 0%,100% { transform: translateY(0); opacity: .5; } 50% { transform: translateY(-9px); opacity: 1; } }
        @keyframes aiShimmer { to { background-position: -200% 0; } }
        @keyframes aiPulse { 0%,100% { transform: scale(1); opacity: .7; } 50% { transform: scale(1.5); opacity: 1; } }
        @keyframes aiTilt { 0%,100% { transform: rotate(-7deg); } 50% { transform: rotate(5deg); } }

        @media(max-width:600px) {
          .ai-thumb { width: 74px; min-height: 74px; }
          .ai-result-head { flex-direction: column-reverse; }
          .ai-match { align-self: flex-end; }
        }

        @media(prefers-reduced-motion:reduce) {
          .ai-page *, .ai-page *::before, .ai-page *::after {
            animation: none !important;
          }
        }
      `}</style>

      <div className="ai-container">
        <div className="ai-topbar">
          <div className="ai-breadcrumb">
            <Link to="/" style={{ color: "var(--muted)", textDecoration: "none" }}>
              Home
            </Link>
            <span>/</span>
            <strong>AI Assistant</strong>
          </div>
        </div>

        <section className="ai-hero">
          <div className="ai-hero-content">
            <span className="ai-eyebrow">
              <span />
              INTELLIGENT HOUSING MATCHING
            </span>

            <h1>
              Find Your Perfect
              <br />
              Student Home.
            </h1>

            <p>
              Your university life deserves the right place.
              Set your preferences and discover housing options
              that fit your budget and lifestyle.
            </p>
          </div>

          <div className="ai-hero-art">
            <div className="ai-orbit">
              <span className="ai-orbit-dot one" />
              <span className="ai-orbit-dot two" />
              <span className="ai-orbit-dot three" />
              <div className="ai-orbit-core">AI</div>
            </div>
          </div>
        </section>

        <div className="ai-intro">
          <div>
            <h2>Personalized Housing Search</h2>
            <p>Tell us what matters to you. We'll help you find the right match.</p>
          </div>
        </div>

        <section className="ai-layout">
          <form className="ai-panel" onSubmit={handleSubmit}>
            <div className="ai-panel-heading">
              <div>
                <h3>Student Preferences</h3>
                <p>Complete your housing requirements</p>
              </div>
              <div className="ai-panel-icon">⚙</div>
            </div>

            <div className="ai-field">
              <div className="ai-label-row">
                <label className="ai-label">Monthly Budget</label>
                <span className="ai-field-hint">EGP / Month</span>
              </div>

              <div className="ai-budget-grid">
                <div className="ai-input-wrap">
                  <input
                    className="ai-input"
                    type="number"
                    min="0"
                    required
                    placeholder="Minimum"
                    value={form.minBudget}
                    onChange={(e) => update("minBudget", e.target.value)} />
                  <small>Min</small>
                </div>

                <div className="ai-input-wrap">
                  <input
                    className="ai-input"
                    type="number"
                    min="0"
                    required
                    placeholder="Maximum"
                    value={form.maxBudget}
                    onChange={(e) => update("maxBudget", e.target.value)} />
                  <small>Max</small>
                </div>
              </div>
            </div>

            <div className="ai-field">
              <div className="ai-label-row">
                <label className="ai-label">Preferred Locations</label>
                <span className="ai-field-hint">
                  {form.locations.length} selected
                </span>
              </div>

              <div className="ai-locations">
                {locations.map((location) => (
                  <label
                    key={location}
                    className={`ai-location ${form.locations.includes(location) ? "active" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={form.locations.includes(location)}
                      onChange={() => toggleLocation(location)} />
                    {location}
                  </label>
                ))}
              </div>
            </div>

            <div className="ai-field">
              <div className="ai-label-row">
                <label className="ai-label">Property Type</label>
              </div>

              <div className="ai-choices">
                {[
                  ["Apartment", "⌂", "Entire apartment"],
                  ["Room", "▣", "Private/shared room"],
                ].map(([value, icon, description]) => (
                  <button
                    key={value}
                    type="button"
                    className={`ai-choice ${form.propertyType === value ? "active" : ""}`}
                    onClick={() => update("propertyType", value)}
                  >
                    <span className="ai-choice-icon">{icon}</span>
                    <span>
                      <strong>{value}</strong>
                      <small>{description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ai-field">
              <div className="ai-label-row">
                <label className="ai-label">Minimum Bedrooms</label>
              </div>

              <select
                className="ai-select"
                value={form.minBedrooms}
                onChange={(e) => update("minBedrooms", e.target.value)}
              >
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? "Any number of bedrooms" : `${n} bedrooms or more`}
                  </option>
                ))}
              </select>
            </div>

            <div className="ai-field">
              <div className="ai-label-row">
                <label className="ai-label">Furnishing Preference</label>
              </div>

              <div className="ai-choices">
                {[
                  ["Furnished", "✦", "Ready to move in"],
                  ["Unfurnished", "⌂", "Without furniture"],
                  ["Any", "◎", "No preference"],
                ].map(([value, icon, description]) => (
                  <button
                    key={value}
                    type="button"
                    className={`ai-choice ${form.furnishing === value ? "active" : ""}`}
                    onClick={() => update("furnishing", value)}
                  >
                    <span className="ai-choice-icon">{icon}</span>
                    <span>
                      <strong>
                        {value === "Any" ? "Any" : value}
                      </strong>
                      <small>{description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              className="ai-submit"
              type="submit"
              disabled={Number(form.minBudget) < 0 ||
                Number(form.maxBudget) < Number(form.minBudget) ||
                form.locations.length === 0}
            >
              <span>✧</span>
              Find My Best Match
              <span>→</span>
            </button>

            <p className="ai-form-note">
              <span>ⓘ</span>
              Your preferences are used to identify housing options
              that best match your requirements.
            </p>
          </form>

          <div className="ai-panel">
            <div className="ai-results-top">
              <div>
                <h3>Recommended Properties</h3>
                <p>
                  {loading
                    ? "Analyzing available properties..."
                    : error
                      ? "Unable to load recommendations"
                      : submitted
                        ? `${results.length} matching ${results.length === 1 ? "property" : "properties"} found${results.length > TOP_N ? ` (top ${TOP_N} shown)` : ""}`
                        : "Your personalized results will appear here"}
                </p>
              </div>

              <span className="ai-state">
                {loading
                  ? "ANALYZING"
                  : error
                    ? "ERROR"
                    : submitted
                      ? "AI RESULTS"
                      : "READY"}
              </span>
            </div>
          {error ? (
            <div className="ai-empty">
              <div className="ai-empty-icon">!</div>
              <h4>Something went wrong</h4>
              <p>{error}</p>
            </div>
          ) : loading ? (
            <div className="ai-loading" aria-live="polite">
              <div className="ai-scan">
                <span />
                <span />
                <span />
              </div>
              <h4>Finding your best matches...</h4>
              <p>Scoring every approved property against your preferences.</p>
              {[0, 1, 2].map((n) => (
                <div className="ai-skel" key={n} style={{ "--i": n }}>
                  <div className="ai-skel-img" />
                  <div className="ai-skel-lines">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              ))}
            </div>
          ) : !submitted ? (
            <div className="ai-empty">
              <div className="ai-empty-icon">✧</div>
              <h4>Your next home starts here</h4>
              <p>
                Complete the preferences form and discover
                properties that fit your needs.
              </p>
            </div>
          ) : results.length > 0 ? (
            <>
              {results.slice(0, TOP_N).map((item, index) => {
                const score = Math.round(item.compatibility_score);
                const breakdown = item.score_breakdown || {};

                return (
                  <Link
                    key={item.property_id}
                    to={`/apartment/${item.property_id}`}
                    className="ai-result"
                    style={{ "--i": index }}
                  >
                    <ResultPhoto src={item.image_url} title={item.title} />

                    <div className="ai-result-main">
                      <div className="ai-result-head">
                        <div className="ai-result-info">
                          <span className="ai-rank-tag">
                            #{index + 1}{index === 0 ? " · Best match" : ""}
                          </span>
                          <h4>{item.title}</h4>
                          <p>{item.district}, {item.city}</p>
                          <div className="ai-result-price">
                            {Number(item.monthly_rent).toLocaleString("en")} EGP / month
                          </div>
                        </div>

                        <div
                          className="ai-match"
                          style={{ "--pct": `${score}%` }}
                          aria-label={`${score}% match`}
                        >
                          <span><CountUp value={score} />%</span>
                        </div>
                      </div>

                      {Array.isArray(item.reason_items) && (
                        <div className="ai-chips">
                          {item.reason_items.map((r) => (
                            <span
                              key={r.key}
                              className={`ai-chip ${r.ok ? "ok" : "no"}`}
                            >
                              {r.ok ? "✓" : "✕"} {r.label}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="ai-bars">
                        {Object.entries(BREAKDOWN_LABELS).map(([key, label]) =>
                          breakdown[key] ? (
                            <div className="ai-bar" key={key} title={`${label}: ${Math.round(breakdown[key].raw_score)}%`}>
                              <span>{label}</span>
                              <i>
                                <b style={{ width: `${Math.round(breakdown[key].raw_score)}%` }} />
                              </i>
                            </div>
                          ) : null
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}

              <p className="ai-preview-note">
                Recommendations are calculated using Weighted Compatibility
                Scoring based on your preferences.
              </p>
            </>
          ) : (
            <div className="ai-empty">
              <div className="ai-empty-icon">⌕</div>
              <h4>No matching properties</h4>
              <p>
                No approved property fits these preferences well enough.
                Try widening the budget or choosing more areas.
              </p>
            </div>
          )}
                  </div>
        </section>

        <RoutePlanner />

        <ChatAssistant
          preferences={{
            min_budget: Number(form.minBudget),
            max_budget: Number(form.maxBudget),
            locations: form.locations,
            property_type: form.propertyType,
            min_bedrooms: Number(form.minBedrooms),
            furnishing: form.furnishing,
          }}
        />
      </div>
    </main>
  );
}