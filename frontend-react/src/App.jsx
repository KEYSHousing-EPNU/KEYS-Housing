import { Lockers } from "@lucasmarkes/hairline/react";
import Navbar from "./components/Navbar";
import Featured from "./components/Featured";
import HowItWorks from "./components/HowItWorks";
import Footer from "./components/Footer";
export default function App() {
  return (
    <>
      <Navbar />
      <div className="hero">
        <div className="hi">
          <div>
            <span className="eyebrow">Student housing marketplace</span>
            <h1>Find the Right Place. Make the Right Choice.</h1>
            <div className="gd"></div>
            <p>Verified apartments, smart matching and clear costs — all in one place.</p>
            <div className="sb">
              <input placeholder="University or area…" />
              <button className="b">Search</button>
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
      <Featured />
      <HowItWorks />
      <Footer />
    </>
  );
}