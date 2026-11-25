import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="fc">
        <div>
          <b>KEYS Housing</b>
          <p>
            Student housing for East Port Said National University: Port Said, Romana, Balouza,
            Al-Shohada and Qantara.
          </p>
        </div>
        <nav aria-label="Explore">
          <b>Explore</b>
          <Link to="/explore">Apartments</Link>
          <Link to="/ai">AI assistant</Link>
          <Link to="/how">How it works</Link>
        </nav>
        <nav aria-label="Account">
          <b>Account</b>
          <Link to="/login">Log in</Link>
          <Link to="/register">Sign up</Link>
        </nav>
        <nav aria-label="Company">
          <b>Company</b>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </div>
      <div className="cp">© 2026 KEYS Housing</div>
    </footer>
  );
}
