/**
 * Starfield density levels — the rewrite's rendering-side equivalent of the
 * original game's `starfield` preference (0 = sparse, 2 = dense; see
 * docs/game_specification.md §13 config table). Kept as a string union rather
 * than the spec's numeric enum because only the renderer consumes it here;
 * the mission/config layer maps its numbers onto these values when it lands
 * (implementation_plan.md, Render layer → Starfield).
 *
 * - `sparse` — only stars at or below the sparse magnitude cutoff (~6.8K of
 *   the Tycho-2 subset); see STARFIELD_CONSTANTS in StarMath.ts.
 * - `dense`  — the full catalog (~71K stars).
 *
 * @see src/render/StarMath.ts — magnitude cutoffs
 * @see src/render/IStarfield.ts — setDensity contract
 */
export type StarDensity = 'sparse' | 'dense';
