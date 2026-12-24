/**
 * One catalog star from `data/starfield/stars.csv` (Tycho-2 subset, VizieR
 * I/259 — see implementation_plan.md, Data layer). The CSV rows are parsed
 * into these records by `parseStarCatalog` (src/render/StarMath.ts).
 *
 * @see src/render/StarMath.ts — parseStarCatalog
 */
export interface StarRecord {
  /** Right ascension in degrees [0, 360), ICRS (≈ J2000). */
  raDeg: number;
  /** Declination in degrees [-90, 90], ICRS (≈ J2000). */
  decDeg: number;
  /**
   * Apparent visual magnitude (smaller = brighter), clamped to
   * [STARFIELD_CONSTANTS.magnitudeMin, STARFIELD_CONSTANTS.magnitudeMax] on
   * parse so invalid rows cannot poison the brightness mapping.
   */
  magnitude: number;
}
