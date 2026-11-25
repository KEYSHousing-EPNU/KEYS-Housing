import { primaryImage } from "./api";

// Shared helpers.

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB") : "\u2014";

// API property -> the shape AptCard expects.
export const toCard = (p) => ({
  id: p.property_id,
  name: p.title || "Untitled",
  area: p.location?.district || p.location?.city || "Unknown",
  beds: p.bedrooms,
  price: Number(p.monthly_rent),
  match: null,
  type: p.property_type,
  bathrooms: p.bathrooms,
  furnished: p.is_furnished,
  image: primaryImage(p.images),
});
