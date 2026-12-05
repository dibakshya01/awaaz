export const TAXONOMY: Record<string, string[]> = {
  road: ["pothole", "road_cave_in", "broken_footpath", "damaged_road"],
  water: ["pipe_leak", "no_supply", "dirty_water"],
  streetlight: ["light_not_working", "exposed_wiring"],
  garbage: ["not_collected", "illegal_dumping", "overflowing_bin"],
  drainage: ["blocked_drain", "waterlogging", "open_manhole"],
  encroachment: ["footpath_blocked", "road_blocked"],
  other: ["other"],
};
export const TYPES = Object.keys(TAXONOMY);
export const SUBCATEGORIES = Object.values(TAXONOMY).flat();

export const DEPARTMENTS = ["Roads", "Water Supply", "Lighting & Electrical", "Solid Waste", "Drainage & Sewerage", "Enforcement", "Ward Office"] as const;
export type Department = (typeof DEPARTMENTS)[number];
export const DEFAULT_DEPARTMENT: Record<string, Department> = {
  road: "Roads", water: "Water Supply", streetlight: "Lighting & Electrical", garbage: "Solid Waste",
  drainage: "Drainage & Sewerage", encroachment: "Enforcement", other: "Ward Office",
};

/** Sample wards for the pilot demo. Not an official delimitation. */
export const WARDS = ["Park Street", "Gariahat", "Salt Lake", "Behala", "Shyambazar", "Dum Dum", "Tollygunge", "New Town"];

export const label = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
