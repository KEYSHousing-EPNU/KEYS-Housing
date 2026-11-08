import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer>
      <div className="fc">
        <div><b>KEYS Housing</b><p>Find the Right Place. Make the Right Choice.</p></div>
        <div><b>Explore</b><Link to="/explore">Apartments</Link><Link to="/ai">AI Assistant</Link><Link to="/how">How it works</Link></div>
        <div><b>Accounts</b><Link to="/login">Login</Link><Link to="/register">Sign up</Link><Link to="/owner">Owner</Link></div>
        <div><b>Company</b><Link to="/about">About</Link><Link to="/contact">Contact</Link></div>
      </div>
      <div className="cp">© 2026 KEYS Housing</div>
    </footer>
  );
}
