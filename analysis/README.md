# Analysis

This workspace contains the two active Python engines of **Team Coinage**:

1. **[`quipu/`](quipu/README.md) — Explainable Huánuco similarity & group matching (Primary analysis, led by Juan Aquino Espinoza):** scores the 500 evaluable Open Quipu records against the 1549 Huánuco reference model (`QU1001`) across 15 explainable variables (with per-variable evidence and adjustable weights) and exports the `combined_neighbors` lists for 5,086 catalog groups in `dataset/processed/group-patterns.json`.
2. **[`reconstruction/`](#visual-reconstruction-reconstruction) — Procedural 2D/3D reconstruction (`quipu-scene/0.2`, Gabriel Eduardo Romero Diez):** builds provenance-labeled scene files from the Open Quipu Large edition using only the Python standard library.

Earlier exploratory scripts from the hackathon's initial window/segmentation experiments are preserved in [`archive/legacy-approach-1/`](../archive/legacy-approach-1/README.md) and are no longer part of the active pipeline, paper, or presentation.

---

## 1. Explainable Huánuco similarity (`quipu/`)

Compares each corpus record (`quipu_id#record_index`, 588 records → 500 evaluable after requiring ≥ 50 % recorded values and removing the `QU0468 = QU0137` duplicate) against the corrected Huánuco reference model (`QU1001`, 26 level-1 pendants, total 4,028, 12 service blocks `B01–B12`).

- **41 intrinsic variables** per record (`features.py`) and **15 explainable similarities** (`similarity.py`, `scoring.py`) grouped into five families: value sequence (`s_align`, `s_align_rel`, `s_profile`, `s_pairs`, `s_halves`), 12/7/5 service blocks (`s_blocks12`, `s_blocks7`, `s_blocks5`), roundness (`s_round`), size/scale (`s_total`, `s_card`, `s_scale`), and relative color (`s_color_bound`, `s_seriation`, `s_cycle`).
- **Default weights:** core = `1.0`, support = `0.5`, relative color = `0.25` (total weight `9.75`). Missing values (`NULL`) are never imputed as `0`; unmeasurable variables contribute `0` to the numerator.
- **3D viewer group export (`front_export.py`):** computes `combined_neighbors` across 5,086 eligible catalog groups (1,864,008 group-to-group comparisons, method `quipu-nivel1-s2-explicable-v1`) using five explainable distances (order ±25 %, equal pairs, roundness, scale, relative color).

Full setup, commands, module table, and Spanish reports: **[`quipu/README.md`](quipu/README.md)** and [`docs/level-one/`](../docs/level-one/s2-reporte.md).

```sh
python -m pip install -r analysis/quipu/requirements.txt
python -I -X utf8 analysis/quipu/build_features.py
python -I -X utf8 analysis/quipu/build_similarity.py
python -I -X utf8 analysis/quipu/front_export.py
python -I -X utf8 analysis/quipu/report_s1.py
python -I -X utf8 analysis/quipu/report_s2.py
python -m pytest analysis/quipu/tests -q
```

---

## 2. Visual reconstruction (`reconstruction/`)

Builds provenance-labeled `quipu-scene/0.2` JSON files from the Large edition. Rationale: [research note](../docs/research/2026-11-27-quipu-visual-reconstruction.md) and [decision](../docs/decisions/2026-11-27-procedural-quipu-reconstruction.md). Pipeline audit: [report](../docs/research/2026-11-28-quipu-pipeline-audit.md).

Requirements: Python 3.10 or later with the standard library only. No install step. Run from the repository root:

```sh
python3 analysis/reconstruction/profile_corpus.py            # dataset profile -> dataset/processed/reconstruction/profile.json
python3 analysis/reconstruction/experiments.py               # inference-rule experiments E1–E4 -> experiments.json
python3 analysis/reconstruction/build_scene.py QU0150 KH0154 # scene -> dataset/processed/reconstruction/scenes/
python3 analysis/reconstruction/validate_corpus.py           # every record, source to 3D -> validation.json (~80 s)
python3 -m unittest discover -s analysis/reconstruction -p 'test_*.py'
```

| Module                      | Role                                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `corpus.py`                 | Read-only connections, repository-relative paths, namespace-to-table mapping. Set `OPEN_QUIPU_DIR` to use another copy of the corpus. |
| `colors.py`                 | Parses Ascher color expressions and resolves them against `okr_ascher_color_dc`                                                       |
| `profile_corpus.py`         | Edition comparison, field completeness, fidelity tiers                                                                                |
| `experiments.py`            | Deterministic validation of layout and imputation rules                                                                               |
| `build_scene.py`            | Record-to-scene producer; raises `RecordNotFound` for an unknown or empty record                                                      |
| `validate_corpus.py`        | Corpus-wide check: cords, values and knots against the source, scene validity, 3D draw ranges, coverage counts and timings            |
| `test_reconstruction.py`    | Regression tests against the organizers' KH0002 example                                                                               |
| `test_pipeline_fidelity.py` | Five records checked against independent SQL; knot reading, color bands, scene validation, scene-to-model consistency                 |
| `test_catalog_viewer.py`    | Viewer catalog, preview rendering, and glTF export checks                                                                             |
