// Lower Thumb League speaker-average tabulation (pure logic, no DOM).
// Rules as described by John (2026-11-23): 8 debates per debater, drop the
// lowest N scores (default 2), forfeits are imputed with the debater's average
// of the rounds actually debated. Tiebreakers are configurable and UNCONFIRMED.

function mean(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

// rounds: array of numbers (speaker points) or null/'F' for a forfeit/no-show.
function tabulate(rounds, opts = {}) {
  const drop = opts.drop ?? 2;
  const played = rounds.filter((r) => typeof r === "number" && !Number.isNaN(r));
  const forfeits = rounds.length - played.length;
  if (played.length === 0) {
    return { average: 0, scored: [], dropped: [], forfeits, imputed: 0, played: 0, total: 0 };
  }
  // Impute each forfeit with the average of rounds actually debated.
  const imputedValue = mean(played);
  const all = rounds.map((r) =>
    typeof r === "number" && !Number.isNaN(r) ? { v: r, imputed: false } : { v: imputedValue, imputed: true }
  );
  // Drop lowest N; imputed scores are dropped last among ties so real scores are never hidden.
  const order = all
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => a.v - b.v || (a.imputed ? 1 : 0) - (b.imputed ? 1 : 0));
  const dropIdx = new Set(order.slice(0, Math.min(drop, all.length - 1)).map((x) => x.i));
  const kept = all.filter((_, i) => !dropIdx.has(i));
  const total = kept.reduce((a, x) => a + x.v, 0);
  return {
    average: total / kept.length,
    total,
    scored: kept.map((x) => x.v),
    dropped: [...dropIdx].map((i) => all[i].v),
    forfeits,
    imputed: imputedValue,
    played: played.length,
  };
}

// debaters: [{name, school, rounds:[...]}] -> ranked list with ties flagged.
function rank(debaters, opts = {}) {
  const rows = debaters.map((d) => ({ ...d, ...tabulate(d.rounds, { ...opts, drop: d.drop ?? opts.drop }) }));
  // Tiebreak (assumed, change if the league differs): average, then total, then fewer forfeits, then highest single score.
  rows.sort(
    (a, b) =>
      b.average - a.average ||
      b.total - a.total ||
      a.forfeits - b.forfeits ||
      Math.max(...b.scored, 0) - Math.max(...a.scored, 0)
  );
  let place = 0;
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    const tied =
      prev &&
      Math.abs(prev.average - r.average) < 1e-9 &&
      Math.abs(prev.total - r.total) < 1e-9 &&
      prev.forfeits === r.forfeits &&
      Math.max(...prev.scored, 0) === Math.max(...r.scored, 0);
    r.place = tied ? prev.place : i + 1;
    r.tied = !!tied || (rows[i + 1] && Math.abs(rows[i + 1].average - r.average) < 1e-9 && rows[i + 1].total === r.total && rows[i + 1].forfeits === r.forfeits && Math.max(...rows[i + 1].scored, 0) === Math.max(...r.scored, 0));
    place = r.place;
  });
  return rows;
}

// CSV: name,school,r1,r2,... ; blank, F, or X = forfeit.
function parseCSV(text) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.toLowerCase().startsWith("name,"))
    .map((l) => {
      const [name, school, ...rest] = l.split(",").map((s) => s.trim());
      const rounds = rest.map((s) => (s === "" || /^[fx]/i.test(s) ? null : Number(s)));
      return { name, school, rounds };
    });
}

if (typeof module !== "undefined") module.exports = { tabulate, rank, parseCSV };
