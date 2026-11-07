import { useState } from "react";

const links = ["Home", "Explore", "AI Assistant", "How it works", "About", "Contact"];

export default function Navbar() {
  const [dark, setDark] = useState(false);

  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
  };

  return (
    <nav className="nav">
      <a className="lg" href="#home">KEYS <i>Housing</i></a>
      <div className="nl">
        {links.map((l) => (
          <a key={l} href="#">{l}</a>
        ))}
        <a href="#">Login</a>
        <a className="nb" href="#">Sign up</a>
        <button className="tg" onClick={toggleTheme}>{dark ? "☀" : "☾"}</button>
      </div>
    </nav>
  );
}