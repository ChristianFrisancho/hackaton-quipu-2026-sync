// Pure domain logic for Juan Aquino Espinoza's Level 1 explainable Huánuco ranking
// (mirrors analysis/quipu/scoring.py so users can inspect all 15 variables and adjust weights live).

export const VARIABLE_ORDER = [
  "s_align",
  "s_blocks12",
  "s_profile",
  "s_pairs",
  "s_halves",
  "s_round",
  "s_blocks5",
  "s_blocks7",
  "s_align_rel",
  "s_total",
  "s_card",
  "s_scale",
  "s_color_bound",
  "s_seriation",
  "s_cycle",
];

export const VARIABLE_LABELS = {
  s_align: "Smith-Waterman alignment (±25%)",
  s_align_rel: "Rescaled alignment (exploratory)",
  s_blocks12: "12 Huánuco blocks (B01–B12)",
  s_blocks5: "5 macro blocks (B01–B12 rolled up)",
  s_blocks7: "7 model groups (illustrative)",
  s_profile: "10-bin log10 profile",
  s_pairs: "Homologous equal pairs",
  s_halves: "Initial/middle halves & final pair",
  s_round: "Roundness (10 / 20 / 40 / 100)",
  s_total: "Total ≈ k·1000",
  s_card: "Cord count ≈ 26 (±3)",
  s_scale: "Log10 median & range",
  s_color_bound: "Color changes at block borders",
  s_seriation: "Seriated color groups",
  s_cycle: "Color cycle",
};

export const BLOCK_NAMES = {
  B01: "Albañiles + agricultores (Cuzco)",
  B02: "Yanaconas y guarda de reyes",
  B03: "Guarniciones Chachapoyas y Quito",
  B04: "Cat. 1 Extractores",
  B05: "Cat. 2 Tejedores",
  B06: "Cat. 3 Pastores",
  B07: "Cat. 4 Productores",
  B08: "Cat. 5 Cazadores",
  B09: "Cat. 6 Artesanos",
  B10: "Local (otros): tambo, cargas, mujeres",
  B11: "Guerra y hamacas",
  B12: "Sembrar sin salir",
};

// Sensitivity presets matching ALT_WEIGHTS in analysis/quipu/scoring.py.
export const WEIGHT_PRESETS = [
  { id: "default", label: "Default (A=1 · B=0.5 · Cr=0.25)" },
  { id: "order_only", label: "Order only" },
  { id: "blocks_only", label: "Blocks only" },
  { id: "no_color", label: "No color" },
  { id: "equal", label: "Equal weights" },
  { id: "core_only", label: "Core A only" },
];

export function presetWeights(presetId, variables = {}, defaultWeights = {}) {
  const keys = Object.keys(defaultWeights).length ? Object.keys(defaultWeights) : VARIABLE_ORDER;
  const out = {};
  for (const key of keys) {
    const meta = variables[key] || {};
    const defW = defaultWeights[key] ?? 0;
    switch (presetId) {
      case "order_only":
        out[key] = meta.orden && meta.fuerza !== "Cr" ? defW : 0;
        break;
      case "blocks_only":
        out[key] = key.startsWith("s_blocks") ? 1 : 0;
        break;
      case "no_color":
        out[key] = meta.fuerza === "Cr" ? 0 : defW;
        break;
      case "equal":
        out[key] = 1;
        break;
      case "core_only":
        out[key] = String(meta.fuerza || "").startsWith("A") ? 1 : 0;
        break;
      default:
        out[key] = defW;
        break;
    }
  }
  return out;
}

function medianOf(values) {
  const finite = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  if (!finite.length) return 0;
  const mid = Math.floor(finite.length / 2);
  return finite.length % 2 === 1 ? finite[mid] : (finite[mid - 1] + finite[mid]) / 2;
}

function weightsEqual(a, b, cols) {
  if (!b) return false;
  return cols.every((k) => Math.abs((Number(a[k]) || 0) - (Number(b[k]) || 0)) < 1e-12);
}

/**
 * Mirrors analysis/quipu/scoring.combine + scoring.rank in pure JS.
 * Missing variables (null/undefined) contribute 0 (never imputed as a positive score).
 * Only records with gates.C1_evaluable receive a rank; non-evaluable records stay unranked at the bottom.
 * When `defaultWeights` is passed and matches `weights`, preserves the exact unrounded Python ranking (0 tie-break drift).
 */
export function recomputeRanking(records = [], weights = {}, defaultWeights = null) {
  const cols = VARIABLE_ORDER.filter((k) => Object.prototype.hasOwnProperty.call(weights, k));
  if (weightsEqual(weights, defaultWeights, cols)) {
    return records.map((rec) => ({
      ...rec,
      defaultRank: rec.rank,
      defaultScore: rec.S_f,
    }));
  }
  const wSum = cols.reduce((acc, k) => acc + Math.max(0, Number(weights[k]) || 0), 0);
  const denom = wSum > 0 ? wSum : 1;

  // Corpus medians over evaluable records (matching scoring.combine).
  const evaluable = records.filter((r) => r.gates?.C1_evaluable);
  const medPool = evaluable.length ? evaluable : records;
  const medians = Object.fromEntries(cols.map((k) => [k, medianOf(medPool.map((r) => r.s?.[k]))]));

  const scored = records.map((rec) => {
    const contrib = {};
    let sf = 0;
    const deltas = [];
    for (const k of cols) {
      const w = Math.max(0, Number(weights[k]) || 0);
      const raw = rec.s?.[k];
      const val = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
      const c = wSum > 0 ? (w * val) / denom : 0;
      contrib[k] = c;
      sf += c;
      if (w > 0) deltas.push([k, (val - medians[k]) * w]);
    }
    deltas.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const suman = deltas
      .filter(([, d]) => d > 1e-9)
      .slice(0, 5)
      .map(([k]) => k);
    const restan = deltas
      .filter(([, d]) => d < -1e-9)
      .slice(0, 5)
      .map(([k]) => k);

    return {
      ...rec,
      defaultRank: rec.rank,
      defaultScore: rec.S_f,
      S_f: sf,
      contrib,
      suman,
      restan,
    };
  });

  const ranked = scored
    .filter((r) => r.gates?.C1_evaluable)
    .sort((a, b) => b.S_f - a.S_f || (a.defaultRank ?? 9999) - (b.defaultRank ?? 9999) || a.record_key.localeCompare(b.record_key));
  ranked.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  const unranked = scored
    .filter((r) => !r.gates?.C1_evaluable)
    .sort((a, b) => b.S_f - a.S_f || a.record_key.localeCompare(b.record_key));
  unranked.forEach((r) => {
    r.rank = null;
  });

  return [...ranked, ...unranked];
}

export function filterRanking(
  rows = [],
  { query = "", onlyEvaluable = true, onlyStrong = false, onlyAccounting = false, onlyWithEvidence = false } = {},
) {
  const q = query.trim().toLowerCase();
  return rows.filter((r) => {
    if (onlyEvaluable && !r.gates?.C1_evaluable) return false;
    if (onlyStrong && !r.gates?.C1_fuerte) return false;
    if (onlyAccounting && !r.gates?.C3_contable) return false;
    if (onlyWithEvidence && !r.evidence) return false;
    if (!q) return true;
    const hay = [r.quipu_id, r.record_key, r.okr_id, r.alias, r.provenance, r.rank != null ? `#${r.rank}` : ""]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}

export function variableList(variables = {}) {
  return VARIABLE_ORDER.filter((k) => !Object.keys(variables).length || variables[k]).map((key) => ({
    key,
    label: VARIABLE_LABELS[key] || key,
    ...(variables[key] || {}),
  }));
}
