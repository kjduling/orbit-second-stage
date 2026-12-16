/**
 * One-time catalog generator for Phase 1.2 — run with:
 *   node scripts/generate-star-catalog.mjs
 *
 * Downloads the Tycho-2 subset used by the in-game starfield from VizieR and
 * writes data/starfield/stars.csv (committed; the runtime never touches the
 * network — see implementation_plan.md §1.2).
 *
 * Source: Tycho-2 main table (VizieR I/259/tyc2), columns RA(ICRS), DE(ICRS),
 * VTmag, filtered to Vt <= 8.5 (~71.6K stars, satisfying the "65K+" ticket
 * requirement). ICRS ≈ J2000 for our purposes.
 * The sparse density level is a magnitude filter, not row subsampling: this
 * script computes the brightest-magnitude cutoff whose star count first reaches
 * SPARSE_TARGET_COUNT (~6.5K) on a 0.05-magnitude grid.
 *
 * Endpoint note: the CDS Strasbourg main site (vizier.cds.unistra.fr) is
 * degraded by a cybersecurity incident (Nov 2026); mirrors are listed on the
 * VizieR home page. We try each mirror in order. Verified quirks of this
 * VizieR version: the table id is "I/259/tyc2" ("I/259/tycho2" errors, bare
 * "I/259" queries every table incl. supplements), and the position columns are
 * named "RA(ICRS)"/"DE(ICRS)" — not RAJ2000/DEJ2000.
 *
 * Output rows are sorted by magnitude DESCENDING (dimmest first) so the runtime
 * can treat the sparse set as a contiguous suffix and draw brightest-last for
 * depth ordering without re-sorting.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** VizieR ASU-TSV mirrors, tried in order (see endpoint note above). */
const MIRRORS = [
  'https://vizier.cfa.harvard.edu',
  'https://vizier.idia.ac.za',
  'http://vizier.nao.ac.jp',
  'http://vizier.china-vo.org',
];

/** Dense-set magnitude ceiling (verified: Vt <= 8.5 -> 71,644 Tycho-2 stars). */
const DENSE_MAGNITUDE_MAX = 8.5;

/** Sparse mode keeps the brightest ~6.5K stars (ticket: "sparse ~6.5K"). */
const SPARSE_TARGET_COUNT = 6500;

/** Cutoff grid resolution — 0.05 mag keeps the emitted constant tidy. */
const CUTOFF_GRID_STEP = 0.05;

/** ASU-TSV query path, shared by the fetch and the CSV provenance header. */
const QUERY = '/viz-bin/asu-tsv?-source=I/259/tyc2&-out.max=9999999&-out=RA(ICRS),DE(ICRS),VTmag';

const REQUEST_TIMEOUT_MS = 300_000;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputPath = join(scriptDir, '..', 'data', 'starfield', 'stars.csv');

/**
 * Fetches the Tycho-2 TSV from the first mirror that responds with data.
 * Returns the raw response text (comment + header + data lines).
 */
async function fetchTycho2() {
  let lastError;
  for (const mirror of MIRRORS) {
    const url = mirror + QUERY;
    try {
      console.log(`[stars] fetching ${url}`);
      // eslint-disable-next-line no-await-in-loop -- sequential mirror retry
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      // eslint-disable-next-line no-await-in-loop -- reading the same sequential request
      const text = await response.text();
      // ASU errors come back as 200 with an "#INFO Error=..." comment line.
      if (text.includes('#INFO\tError=')) {
        const errorLine = text.split('\n').find((line) => line.includes('#INFO\tError='));
        throw new Error(`VizieR reported: ${errorLine}`);
      }
      if (!text.includes('RA(ICRS)')) {
        throw new Error('response contains no RA(ICRS) column — wrong endpoint?');
      }
      return { text, mirror };
    } catch (error) {
      console.warn(`[stars] mirror ${mirror} failed: ${error.message}`);
      lastError = error;
      // eslint-disable-next-line no-await-in-loop -- backoff between mirror attempts
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`all VizieR mirrors failed (last: ${lastError?.message})`);
}

/**
 * Parses ASU-TSV text into { raDeg, decDeg, magnitude } records.
 *
 * Column positions are resolved from the header line by NAME (VizieR may
 * reorder requested columns). '#' comment lines, blank lines, the units row,
 * and the '------' separator row are skipped; rows with unparseable numbers
 * are dropped.
 */
function parseAsuTsv(text) {
  const lines = text.split('\n');
  let columns = null;
  let raIndex = -1;
  let decIndex = -1;
  let magIndex = -1;
  const stars = [];

  for (const line of lines) {
    if (line.startsWith('#') || line.trim() === '') continue;
    const fields = line.split('\t');

    if (columns === null) {
      // First data-ish line is the column-name header.
      columns = fields.map((name) => name.trim());
      raIndex = columns.indexOf('RA(ICRS)');
      decIndex = columns.indexOf('DE(ICRS)');
      magIndex = columns.indexOf('VTmag');
      if (raIndex < 0 || decIndex < 0 || magIndex < 0) {
        throw new Error(`expected RA(ICRS)/DE(ICRS)/VTmag columns, got: ${columns.join(', ')}`);
      }
      continue;
    }

    // Skip the units row and the '------' separator row.
    if (fields[0].startsWith('-') || fields[0] === 'deg' || fields[0] === 'mag') continue;

    const raDeg = Number.parseFloat(fields[raIndex]);
    const decDeg = Number.parseFloat(fields[decIndex]);
    const magnitude = Number.parseFloat(fields[magIndex]);
    if (!Number.isFinite(raDeg) || !Number.isFinite(decDeg) || !Number.isFinite(magnitude)) {
      continue;
    }
    stars.push({ raDeg, decDeg, magnitude });
  }

  return stars;
}

/**
 * Finds the sparse cutoff: the smallest magnitude on the CUTOFF_GRID_STEP grid
 * whose "stars at or below" count first reaches SPARSE_TARGET_COUNT.
 */
function computeSparseCutoff(stars) {
  const sorted = [...stars].sort((a, b) => a.magnitude - b.magnitude);
  for (let cutoff = CUTOFF_GRID_STEP; cutoff <= DENSE_MAGNITUDE_MAX; cutoff += CUTOFF_GRID_STEP) {
    const rounded = Math.round(cutoff / CUTOFF_GRID_STEP) * CUTOFF_GRID_STEP;
    // Binary search for the first index above the cutoff.
    let low = 0;
    let high = sorted.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sorted[mid].magnitude <= rounded) low = mid + 1;
      else high = mid;
    }
    if (low >= SPARSE_TARGET_COUNT) return Number(rounded.toFixed(2));
  }
  throw new Error('no cutoff on the grid reaches the sparse target count');
}

async function main() {
  const { text, mirror } = await fetchTycho2();
  const all = parseAsuTsv(text);
  console.log(`[stars] parsed ${all.length} rows from ${mirror}`);

  const dense = all.filter((star) => star.magnitude <= DENSE_MAGNITUDE_MAX);
  if (dense.length < 65_000) {
    throw new Error(`only ${dense.length} stars at Vt <= ${DENSE_MAGNITUDE_MAX} — need 65,000+`);
  }

  const sparseCutoff = computeSparseCutoff(dense);
  const sparseCount = dense.filter((star) => star.magnitude <= sparseCutoff).length;
  console.log(
    `[stars] dense=${dense.length} (Vt <= ${DENSE_MAGNITUDE_MAX}), ` +
      `sparse=${sparseCount} (Vt <= ${sparseCutoff})`,
  );

  // Dimmest first so the runtime's sparse set is a contiguous suffix and the
  // index-buffer draw order ends on the brightest stars.
  dense.sort((a, b) => b.magnitude - a.magnitude);

  const header = [
    '# Orbit starfield catalog — Tycho-2 subset (VizieR I/259)',
    `# source: ${mirror}${QUERY}`,
    `# retrieved: ${new Date().toISOString()}`,
    `# filter: VTmag <= ${DENSE_MAGNITUDE_MAX} (dense); sparse cutoff VTmag <= ${sparseCutoff}`,
    `# rows: ${dense.length} dense / ${sparseCount} sparse; sorted by magnitude descending`,
    '# columns: ra_deg,dec_deg,vtmag (ICRS ≈ J2000)',
  ].join('\n');

  const body = dense
    .map(
      (star) => `${star.raDeg.toFixed(4)},${star.decDeg.toFixed(4)},${star.magnitude.toFixed(3)}`,
    )
    .join('\n');

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${header}\n${body}\n`, 'utf8');
  console.log(`[stars] wrote ${outputPath}`);
}

main().catch((error) => {
  console.error('[stars] FAIL', error.message);
  process.exit(1);
});
