import { createContext, useContext, useState } from "react";

const Ctx = createContext(null);
export const useFav = () => useContext(Ctx);

export function FavProvider({ children }) {
  const [fav, setFav] = useState(new Set());
  const toggle = (id) =>
    setFav((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return <Ctx.Provider value={{ fav, toggle }}>{children}</Ctx.Provider>;
}
