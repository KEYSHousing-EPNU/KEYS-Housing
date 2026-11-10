import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth";

/**
 * Only render the page for the given role(s).
 *   <RequireRole roles={["Admin"]}><Admin /></RequireRole>
 *
 * This only decides what the website shows. The server checks the role again
 * on every request, so it is not the real security.
 */
export default function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Please log in</h2>
          <p className="mu">You need to log in to see this page.</p>
          <Link className="b" to="/login" state={{ from: location }}>
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (!roles.includes(user.role)) {
    return (
      <div className="w">
        <div className="cd empty">
          <h2>Not available for your account</h2>
          <p className="mu">
            This page is only for {roles.join(" / ").toLowerCase()} accounts.
          </p>
          <Link className="b" to="/">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
