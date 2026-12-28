import { useEffect, useMemo, useState } from "react";
import {
  BLOCK_NAMES,
  VARIABLE_LABELS,
  WEIGHT_PRESETS,
  filterRanking,
  presetWeights,
  recomputeRanking,
  variableList,
} from "../../domain/huanucoRanking.js";
import { recordHref } from "../../domain/routes.js";
import Preview from "../common/Preview.jsx";

const fmt = (n, digits = 3) => (typeof n === "number" && Number.isFinite(n) ? n.toFixed(digits) : "∅");
const fmtPct = (n) => (typeof n === "number" && Number.isFinite(n) ? `${(n * 100).toFixed(1)}%` : "∅");

function rankDelta(row, customWeights) {
  if (!customWeights || row.rank == null || row.defaultRank == null) return null;
  const diff = row.defaultRank - row.rank;
  if (diff === 0) return { text: "=", cls: "flat" };
  return diff > 0 ? { text: `↑${diff}`, cls: "up" } : { text: `↓${Math.abs(diff)}`, cls: "down" };
}

function WeightPanel({ varsMeta, weights, preset, onPreset, onWeightChange, onReset }) {
  const [open, setOpen] = useState(false);
  const groups = [
    ["A", "Core (A · default 1.0)"],
    ["A/2", "Alt block levels (A/2 · default 0.5)"],
    ["B", "Support (B · default 0.5)"],
    ["Cr", "Relative color (Cr · default 0.25)"],
  ];
  return (
    <section className="hr-weights" aria-label="Explainable weights and sensitivity presets">
      <div className="hr-weights-bar">
        <div className="hr-presets" role="group" aria-label="Sensitivity presets">
          <span className="hud-label">Sensitivity</span>
          <div className="seg hr-preset-seg">
            {WEIGHT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn"
                aria-pressed={preset === p.id}
                onClick={() => onPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="hr-weight-actions">
          <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Hide 15 sliders" : "Adjust 15 weights"}
          </button>
          {preset !== "default" && (
            <button type="button" className="btn" onClick={onReset}>
              Reset
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="hr-sliders-grid">
          {groups.map(([code, title]) => {
            const items = varsMeta.filter((v) => v.fuerza === code);
            if (!items.length) return null;
            return (
              <div className="hr-slider-group" key={code}>
                <h3>{title}</h3>
                {items.map((v) => {
                  const val = weights[v.key] ?? 0;
                  return (
                    <label className="hr-slider-row" key={v.key}>
                      <span className="hr-slider-meta">
                        <code>{v.patron}</code>
                        <span>{v.label}</span>
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={val}
                        onChange={(e) => onWeightChange(v.key, Number(e.target.value))}
                      />
                      <span className="hr-slider-val">{val.toFixed(2)}</span>
                    </label>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function GatesBar({ gates }) {
  if (!gates) return null;
  return (
    <div className="hr-gates" aria-label="Transparency gates C1 to C4">
      <span className={`chip ${gates.C1_evaluable ? "m" : "w"}`} title="C1 evaluability: ≥50% known values and ≥5 cords">
        {gates.C1_evaluable ? (gates.C1_fuerte ? "C1 strong (≥80% values)" : "C1 evaluable") : "C1 excluded"}
      </span>
      <span className={`chip ${gates.C3_contable ? "m" : "i"}`} title="C3 accounting signal: Benford leading-digit cosine ≥ 0.6">
        {gates.C3_contable ? "C3 accounting (Benford)" : "C3 non-Benford"}
      </span>
      {gates.C2_advertencia && (
        <span className="chip w" title="C2 duplicate / data warning">
          C2 note: {gates.C2_advertencia}
        </span>
      )}
      <span className="chip i" title="C4 recorded provenance (never scored)">
        C4 {gates.C4_procedencia || "no provenance"}
      </span>
    </div>
  );
}

function VariablesBreakdown({ selected, varsMeta, weights }) {
  const maxContrib = Math.max(
    0.001,
    ...varsMeta.map((v) => selected.contrib?.[v.key] ?? 0),
  );
  return (
    <section className="hr-section" aria-label="15 explainable variables">
      <header className="hr-section-head">
        <h3>15 Explainable Variables (S_f = Σ w · s / Σ w)</h3>
        <span>
          Missing values: {selected.n_missing} of {varsMeta.length} (never imputed as zero)
        </span>
      </header>
      <div className="hr-var-table" role="table">
        <div className="hr-var-row head" role="row">
          <span>Var</span>
          <span>Feature</span>
          <span className="num">w</span>
          <span>s_j</span>
          <span className="num">contrib</span>
        </div>
        {varsMeta.map((v) => {
          const raw = selected.s?.[v.key];
          const missing = raw == null || !Number.isFinite(raw);
          const w = weights[v.key] ?? 0;
          const c = selected.contrib?.[v.key] ?? 0;
          const helps = selected.suman?.includes(v.key);
          const hurts = selected.restan?.includes(v.key);
          return (
            <div
              className={`hr-var-row${helps ? " is-help" : hurts ? " is-hurt" : ""}${w === 0 ? " is-muted" : ""}`}
              role="row"
              key={v.key}
            >
              <span className="hr-var-code">
                <code>{v.patron}</code>
                <small>{v.fuerza}</small>
              </span>
              <span className="hr-var-name" title={v.nota || v.label}>
                <strong>{v.label}</strong>
                {v.nota && <small>{v.nota}</small>}
              </span>
              <span className="num mono">{w.toFixed(2)}</span>
              <span className="hr-bar-cell">
                <span className="hr-bar">
                  <i style={{ width: `${missing ? 0 : Math.min(100, raw * 100)}%` }} />
                </span>
                <span className="mono">{missing ? "∅" : raw.toFixed(2)}</span>
              </span>
              <span className="num mono" title={`Contribution to S_f (${((c / maxContrib) * 100).toFixed(0)}% of max)`}>
                {w === 0 || missing ? "—" : `+${c.toFixed(3)}`}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EvidenceTables({ evidence, recordTitle }) {
  const [tab, setTab] = useState("align");
  if (!evidence) {
    return (
      <section className="hr-section">
        <p className="foot">
          Cord-by-cord alignment (<code>s_align</code>) and 12-block breakdown (<code>s_blocks12</code>) tables are
          bundled for the default Top 50 candidates; all 15 variable scores and contributions for {recordTitle} are
          shown above.
        </p>
      </section>
    );
  }
  const align = evidence.s_align;
  const blocks = evidence.s_blocks12;
  return (
    <section className="hr-section" aria-label="Deep structural evidence">
      <header className="hr-section-head">
        <h3>Structural Evidence</h3>
        <div className="seg">
          <button type="button" className="btn" aria-pressed={tab === "align"} onClick={() => setTab("align")}>
            Cord alignment (P01 · {align?.pairs?.length ?? 0} pairs)
          </button>
          <button type="button" className="btn" aria-pressed={tab === "blocks"} onClick={() => setTab("blocks")}>
            12 Huánuco blocks (B01–B12)
          </button>
        </div>
      </header>

      {tab === "align" && align && (
        <div className="hr-evidence-box">
          <p className="hr-evidence-summary">
            Direction: <strong>{align.direction}</strong> · Candidate span:{" "}
            <code>
              [{align.cand_span?.[0]}–{align.cand_span?.[1]}]
            </code>{" "}
            · Model span:{" "}
            <code>
              [{align.model_span?.[0]}–{align.model_span?.[1]}]
            </code>{" "}
            · Within ±25% (T9):{" "}
            <strong>
              {align.n_within_T9} / {align.n_aligned}
            </strong>{" "}
            · Model coverage: <strong>{fmtPct(align.coverage_model)}</strong>
          </p>
          <div className="hr-data-table-wrap">
            <table className="hr-data-table">
              <thead>
                <tr>
                  <th>Cand #</th>
                  <th className="num">Cand value</th>
                  <th>Model #</th>
                  <th className="num">Model value</th>
                  <th>Block</th>
                  <th>Huánuco service</th>
                  <th className="num">Match</th>
                </tr>
              </thead>
              <tbody>
                {(align.pairs || []).map((p, idx) => (
                  <tr key={`${p.cand_pos}-${p.model_cord}-${idx}`} className={p.match >= 0.99 ? "is-exact" : ""}>
                    <td className="mono">{p.cand_pos}</td>
                    <td className="num mono">{p.cand_value == null ? "∅" : p.cand_value}</td>
                    <td className="mono">{p.model_cord}</td>
                    <td className="num mono">{p.model_value == null ? "∅" : p.model_value}</td>
                    <td className="mono">{p.block}</td>
                    <td>{p.service}</td>
                    <td className="num mono">{fmt(p.match, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "blocks" && blocks && (
        <div className="hr-evidence-box">
          <p className="hr-evidence-summary">
            L1 distance: <strong>{fmt(blocks.L1, 4)}</strong> · Known total:{" "}
            <strong>{blocks.total != null ? blocks.total.toLocaleString("en") : "—"}</strong> · Incomplete blocks (with
            NULL cords): <strong>{blocks.n_incomplete}</strong>
            {blocks.n_incomplete > 0 && " (sums marked ≥ are lower bounds)"}
          </p>
          <div className="hr-data-table-wrap">
            <table className="hr-data-table">
              <thead>
                <tr>
                  <th>Block</th>
                  <th>Cords</th>
                  <th className="num">Sum</th>
                  <th className="num">Cand %</th>
                  <th className="num">Model %</th>
                  <th className="num">Δ pts</th>
                </tr>
              </thead>
              <tbody>
                {(blocks.blocks || []).map((b) => {
                  const diffPts = typeof b.diff === "number" ? b.diff * 100 : null;
                  return (
                    <tr key={b.block} className={b.incomplete ? "is-incomplete" : ""}>
                      <td>
                        <code className="hr-blk">{b.block}</code> {BLOCK_NAMES[b.block] || ""}
                      </td>
                      <td className="mono">
                        {b.cand_cords?.[0]}–{b.cand_cords?.[1]} <small>({b.n_cords})</small>
                      </td>
                      <td className="num mono">{b.sum_text}</td>
                      <td className="num mono">{fmtPct(b.prop)}</td>
                      <td className="num mono">{fmtPct(b.prop_model)}</td>
                      <td className="num mono">
                        {diffPts == null ? "—" : `${diffPts > 0 ? "+" : ""}${diffPts.toFixed(1)}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default function HuanucoRankingView({ data, error, dark, initialKey = null }) {
  const [preset, setPreset] = useState("default");
  const [weights, setWeights] = useState(null);
  const [query, setQuery] = useState("");
  const [onlyEvaluable, setOnlyEvaluable] = useState(true);
  const [onlyStrong, setOnlyStrong] = useState(false);
  const [onlyAccounting, setOnlyAccounting] = useState(false);
  const [onlyWithEvidence, setOnlyWithEvidence] = useState(false);
  const [selectedKey, setSelectedKey] = useState(null);
  const [limit, setLimit] = useState(80);

  useEffect(() => {
    if (data?.weights && !weights) setWeights({ ...data.weights });
  }, [data, weights]);

  const activeWeights = weights || data?.weights || {};
  const varsMeta = useMemo(() => variableList(data?.variables || {}), [data]);

  const ranked = useMemo(() => {
    if (!data?.records) return [];
    return recomputeRanking(data.records, activeWeights, data.weights);
  }, [data, activeWeights]);

  useEffect(() => {
    if (!initialKey || !ranked.length) return;
    const hit = ranked.find((r) => r.key === initialKey);
    if (!hit) return;
    if (!hit.gates?.C1_evaluable) setOnlyEvaluable(false);
    setSelectedKey(hit.record_key);
  }, [initialKey, ranked.length]);

  const filtered = useMemo(
    () => filterRanking(ranked, { query, onlyEvaluable, onlyStrong, onlyAccounting, onlyWithEvidence }),
    [ranked, query, onlyEvaluable, onlyStrong, onlyAccounting, onlyWithEvidence],
  );

  useEffect(() => {
    if (!filtered.length) return;
    if (!selectedKey || !filtered.some((r) => r.record_key === selectedKey)) {
      setSelectedKey(filtered[0].record_key);
    }
  }, [filtered, selectedKey]);

  const selected = filtered.find((r) => r.record_key === selectedKey) || filtered[0] || null;
  const customWeights = preset !== "default";

  const handlePreset = (id) => {
    setPreset(id);
    setWeights(presetWeights(id, data?.variables || {}, data?.weights || {}));
  };

  const handleWeightChange = (key, value) => {
    setPreset("custom");
    setWeights((prev) => ({ ...(prev || data?.weights || {}), [key]: value }));
  };

  const handleReset = () => {
    setPreset("default");
    setWeights({ ...(data?.weights || {}) });
  };

  if (error) {
    return <p className="hv-error">The Level 1 Huánuco ranking is unavailable: {error}</p>;
  }
  if (!data) {
    return <p className="hv-note">Loading Level 1 explainable ranking (586 quipus · 15 variables)…</p>;
  }

  const evaluableCount = ranked.filter((r) => r.gates?.C1_evaluable).length;
  const selectedTitle = selected
    ? `${selected.quipu_id || selected.record_key.split(":")[0]} / ${selected.okr_id}`
    : "";

  return (
    <div className="hr-root">
      <div className="hr-intro">
        <div>
          <strong>Level 1 Explainable Ranking</strong> · Model: <code>{data.model}</code> · Method:{" "}
          <code>{data.method}</code>
        </div>
        <p className="hv-note">
          {evaluableCount} evaluable records (C1) of {ranked.length} catalogued · 15 transparent variables · Missing
          values never count as zero · C1–C4 gates are flags, never scores.
        </p>
      </div>

      <WeightPanel
        varsMeta={varsMeta}
        weights={activeWeights}
        preset={preset}
        onPreset={handlePreset}
        onWeightChange={handleWeightChange}
        onReset={handleReset}
      />

      <div className="hr-layout">
        <aside className="hr-list-col" aria-label="Ranked catalog quipus">
          <div className="hr-filters">
            <label className="sr-only" htmlFor="hr-search">
              Filter ranking by QU, KH, alias or provenance
            </label>
            <input
              id="hr-search"
              type="search"
              placeholder="Search QU, KH, alias, place or #rank"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="hr-filter-pills">
              <button
                type="button"
                className="btn"
                aria-pressed={onlyEvaluable}
                onClick={() => setOnlyEvaluable((v) => !v)}
              >
                C1 evaluable
              </button>
              <button
                type="button"
                className="btn"
                aria-pressed={onlyStrong}
                onClick={() => setOnlyStrong((v) => !v)}
              >
                C1 strong
              </button>
              <button
                type="button"
                className="btn"
                aria-pressed={onlyAccounting}
                onClick={() => setOnlyAccounting((v) => !v)}
              >
                C3 Benford
              </button>
              <button
                type="button"
                className="btn"
                aria-pressed={onlyWithEvidence}
                onClick={() => setOnlyWithEvidence((v) => !v)}
              >
                Top-50 evidence
              </button>
            </div>
            <p className="hr-count">
              Showing {Math.min(limit, filtered.length)} of {filtered.length} records
            </p>
          </div>

          <ol className="hr-list">
            {filtered.slice(0, limit).map((row) => {
              const delta = rankDelta(row, customWeights);
              const isSelected = selected?.record_key === row.record_key;
              return (
                <li key={row.record_key}>
                  <button
                    type="button"
                    className={`hr-row${isSelected ? " is-active" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedKey(row.record_key)}
                  >
                    <span className="hr-row-rank mono">
                      {row.rank != null ? `#${row.rank}` : "excl."}
                      {delta && <small className={`hr-delta ${delta.cls}`}>{delta.text}</small>}
                    </span>
                    <span className="hr-row-main">
                      <strong>
                        {row.quipu_id || row.record_key.split(":")[0]} / {row.okr_id}
                      </strong>
                      <small>
                        {[row.alias, row.provenance || "no provenance"].filter(Boolean).join(" · ")}
                      </small>
                    </span>
                    <span className="hr-row-score mono">
                      <b>{fmt(row.S_f, 3)}</b>
                      <span className="hr-mini-bar">
                        <i style={{ width: `${Math.min(100, (row.S_f || 0) * 100)}%` }} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {filtered.length > limit && (
            <button type="button" className="btn hr-more" onClick={() => setLimit((n) => n + 150)}>
              Show more ({filtered.length - limit} remaining)
            </button>
          )}
        </aside>

        <main className="hr-detail-col" aria-label="Selected candidate dossier">
          {!selected ? (
            <p className="hv-note">No records match the current filter.</p>
          ) : (
            <>
              <header className="hr-dossier-head">
                <div>
                  <p className="eyebrow">
                    {selected.rank != null ? `Rank #${selected.rank} of ${evaluableCount}` : "Excluded by C1"}
                    {customWeights && selected.defaultRank != null && ` · default #${selected.defaultRank}`}
                    {selected.cord_count != null && ` · ${selected.cord_count} cords`}
                  </p>
                  <h2>
                    {selectedTitle}
                    {selected.alias && <small> · {selected.alias}</small>}
                  </h2>
                  <GatesBar gates={selected.gates} />
                </div>
                <div className="hr-dossier-score">
                  <b>{fmt(selected.S_f, 3)}</b>
                  <span>S_f explainable score</span>
                  {selected.key && (
                    <a className="sim-open" href={recordHref({ key: selected.key, group: null })}>
                      Open {selected.okr_id} in 3D →
                    </a>
                  )}
                </div>
              </header>

              {(selected.suman?.length > 0 || selected.restan?.length > 0) && (
                <div className="hr-drivers">
                  {selected.suman?.length > 0 && (
                    <div>
                      <span className="hud-label">Above corpus median</span>
                      <div className="hr-driver-chips">
                        {selected.suman.map((k) => (
                          <span className="chip m" key={k} title={VARIABLE_LABELS[k]}>
                            + {k} ({fmt(selected.s?.[k], 2)})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.restan?.length > 0 && (
                    <div>
                      <span className="hud-label">Below corpus median</span>
                      <div className="hr-driver-chips">
                        {selected.restan.map((k) => (
                          <span className="chip i" key={k} title={VARIABLE_LABELS[k]}>
                            − {k} ({fmt(selected.s?.[k], 2)})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="hr-previews">
                <figure className="hr-preview-card">
                  <figcaption>
                    <strong>Huánuco Reference Model</strong>
                    <span>QU1001 · 26 pendants · 12 blocks (B01–B12)</span>
                  </figcaption>
                  <Preview url="/huanuco-all.glb" label="Huánuco reference model" dark={dark} />
                </figure>
                {selected.key && (
                  <figure className="hr-preview-card">
                    <figcaption>
                      <strong>{selectedTitle}</strong>
                      <span>
                        {selected.provenance || "Provenance not recorded"}
                        {selected.cord_count != null ? ` · ${selected.cord_count} cords` : ""}
                      </span>
                    </figcaption>
                    <Preview url={`/${selected.key}.glb`} label={`3D model of ${selectedTitle}`} dark={dark} />
                  </figure>
                )}
              </div>

              <VariablesBreakdown selected={selected} varsMeta={varsMeta} weights={activeWeights} />
              <EvidenceTables evidence={selected.evidence} recordTitle={selectedTitle} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
