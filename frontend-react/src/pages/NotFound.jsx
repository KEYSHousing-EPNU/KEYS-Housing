import { Link } from "react-router-dom";
import { Query } from "@lucasmarkes/hairline/react";

export default function NotFound() {
  return (
    <div className="w ctr">
      <div className="hl-fig fig200"><Query label="Question mark" /></div>
      <div className="st big4">404</div>
      <h2>Page not found</h2>
      <Link className="b" to="/">Back home</Link>
    </div>
  );
}
