import { useEffect, useState } from "react";
import { apiFetch } from "./api";

// Listing area label (as owners type it) -> route-planner node id.
export const AREA_NODE = {
  "حي الشرق": "area-sharq",
  "حي العرب": "area-arab",
  "مركز رمانة": "area-romana",
  "رمانة": "area-romana",
  "القنطرة": "area-qantara",
  "القنطرة شرق": "area-qantara",
  "بالوظة": "area-balouza",
  "الشهداء": "area-shohada",
};

// One request is shared by every card and page.
let pending = null;
const loadCommute = () => {
  pending ??= apiFetch("/api/routes/commute")
    .then((d) => Object.fromEntries(d.areas.map((a) => [a.id, { cost: a.cost, minutes: a.minutes }])))
    .catch(() => {
      pending = null; // try again next time
      return {};
    });
  return pending;
};

// { "area-romana": { cost, minutes }, ... } (empty until loaded)
export function useCommuteMap() {
  const [map, setMap] = useState({});

  useEffect(() => {
    let active = true;
    loadCommute().then((m) => active && setMap(m));
    return () => {
      active = false;
    };
  }, []);

  return map;
}

// Cheapest trip from a listing's area to the university, or null if unknown.
export default function useCommute(area) {
  const map = useCommuteMap();
  return map[AREA_NODE[area]] || null;
}
