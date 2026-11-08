import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const links = [["Home", "/"], ["Explore", "/explore"], ["AI Assistant", "/ai"], ["How it works", "/how"], ["About", "/about"], ["Contact", "/contact"]];

export default function Navbar() {
  const [dark, setDark] = useState(false);
  const toggle = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    setDark(!dark);
  };
  return (
    <nav className="nav">
      <Link className="lg" to="/">KEYS <i>Housing</i></Link>
      <div className="nl">
        {links.map(([l, p]) => <NavLink key={p} to={p} end={p === "/"}>{l}</NavLink>)}
        <NavLink to="/favorites">♡</NavLink>
        <Link to="/login">Login</Link>
        <Link className="nb" to="/register">Sign up</Link>
        <button className="tg" onClick={toggle}>{dark ? "☀" : "☾"}</button>
      </div>
    </nav>
  );
}
