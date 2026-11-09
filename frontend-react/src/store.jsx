import { createContext, useContext, useState } from "react";

const Ctx = createContext(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useFav = () => useContext(Ctx);

const KEY = "keys_favorites";

// Favorites are kept in the browser so they survive a page refresh.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function save(set) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    /* storage blocked: favorites just last for this visit */
  }
}

export function FavProvider({ children }) {
  const [fav, setFav] = useState(load);

  const toggle = (id) =>
    setFav((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      save(n);
      return n;
    });

  return <Ctx.Provider value={{ fav, toggle }}>{children}</Ctx.Provider>;
}
