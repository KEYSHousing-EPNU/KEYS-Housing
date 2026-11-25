import { Link } from "react-router-dom";

// One empty-state card for every page: a hairline figure, a title, a hint and
// an optional call-to-action link.
export default function EmptyState({ figure, title, text, to, action }) {
  return (
    <div className="cd empty">
      {figure && <div className="hl-fig on-card fig200">{figure}</div>}
      {title && <h3>{title}</h3>}
      {text && <p className="mu">{text}</p>}
      {to && (
        <Link className="b" to={to}>
          {action}
        </Link>
      )}
    </div>
  );
}
