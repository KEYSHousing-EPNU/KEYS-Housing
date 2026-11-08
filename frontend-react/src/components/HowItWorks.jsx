import { Hub } from "@lucasmarkes/hairline/react";

const steps = [
  ["Set preferences", "Budget, area and priorities."],
  ["Get matched", "Ranked scores 0–100%."],
  ["Contact the owner", "Send a request in one tap."],
];

export default function HowItWorks() {
  return (
    <div className="w">
      <h2>How it works</h2>
      <div className="hw">
        <div className="stk">
          {steps.map(([t, d], i) => (
            <div className="cd stp" key={t}>
              <b>{i + 1}</b>
              <div>
                <h3>{t}</h3>
                <span className="mu">{d}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="hl-fig">
          <Hub label="Matching hub" />
        </div>
      </div>

      <div className="cd cta">
        <div>
          <h3>Smart Housing Assistant</h3>
          <p>Scores, routes and costs in one place.</p>
        </div>
        <a className="b" href="#">Try it</a>
      </div>
    </div>
  );
}