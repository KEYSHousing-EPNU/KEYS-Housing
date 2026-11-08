
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const links = [
  ["Home", "/"],
  ["Explore", "/explore"],
  ["AI Assistant", "/ai"],
  ["How it works", "/how"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export default function Navbar() {
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === "dark"
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    setDark(next);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="nav-wrapper">
      <nav className="nav nav-premium">
        <Link className="brand" to="/" onClick={closeMenu}>
          <span className="brand-mark">K</span>
          <span className="brand-name">
            KEYS <i>Housing</i>
            <small>STUDENT LIVING</small>
          </span>
        </Link>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div className={`nav-links ${menuOpen ? "menu-open" : ""}`}>
          {links.map(([label, path]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={closeMenu}
            >
              {label}
            </NavLink>
          ))}

          <div className="mobile-actions">
            <NavLink to="/favorites" onClick={closeMenu}>
              ♡ Favorites
            </NavLink>
            <Link to="/login" onClick={closeMenu}>
              Login
            </Link>
            <Link className="nav-signup" to="/register" onClick={closeMenu}>
              Sign up
            </Link>
          </div>
        </div>

        <div className="nav-actions">
          <NavLink
            className="favorite-link"
            to="/favorites"
            aria-label="Favorites"
            title="Favorites"
          >
            ♡
          </NavLink>

          <Link className="login-link" to="/login">
            Login
          </Link>

          <Link className="nav-signup" to="/register">
            Sign up
          </Link>

          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title="Toggle theme"
          >
            {dark ? "☀" : "☾"}
          </button>
        </div>
      </nav>
    </header>
  );
}
