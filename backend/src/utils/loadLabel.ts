export type LoadLabel = "Low" | "Moderate" | "High";

/** Maps a 0-100 load value to the contract's label enum. */
export function loadLabel(value: number): LoadLabel {
  if (value < 34) return "Low";
  if (value < 67) return "Moderate";
  return "High";
}
