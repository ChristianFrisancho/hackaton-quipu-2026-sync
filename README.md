<div align="center">

# Quipu · Patterns in the knots

### Explainable Huánuco similarity. Procedural 3D reconstruction. Evidence you can trace.

**Global Quipu Hackathon 2026 · Team Coinage**<br>
Cusco, Peru & online

[![Event](https://img.shields.io/badge/Hackathon-Quipu_2026-A8481A?style=flat-square)](https://hackatonquipu.com/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-AWS_Amplify_%2B_Lambda-C38A36?style=flat-square)](https://main.d2cqf1ir62zffl.amplifyapp.com/)
[![Corpus](https://img.shields.io/badge/Corpus-Open_Quipu-2F5D46?style=flat-square)](dataset/README.md)
[![Analysis](https://img.shields.io/badge/Analysis-15_Explainable_Variables-365D73?style=flat-square)](analysis/quipu/README.md)
[![License](https://img.shields.io/badge/Code_license-Apache_2.0-2F5D46?style=flat-square)](LICENSE)

**Exploring structural, numerical, and relative-color compatibility between archaeological quipus and the 1549 Huánuco ethnohistorical model — variable by variable, with cord-level evidence and 3D inspection.**

**[Live 3D Demo (AWS)](https://main.d2cqf1ir62zffl.amplifyapp.com/)** · **[Explainable Huánuco Ranking](https://main.d2cqf1ir62zffl.amplifyapp.com/#/huanuco)** · **[Algorithm](#explainable-huanuco-algorithm)** · **[Deploy on AWS](#deploy-and-run-the-3d-viewer)** · **[How to cite](#how-to-cite)**

</div>

---

## The challenge

In **1549**, the Chupaychos of Huánuco declared their Inca labor obligations (_mit'a_) from a quipu that no longer survives physically. Based on John Murra's transcription and Alejo Rojas's modern reconstruction (`QU1001`, 26 level-1 pendants summing `4,028`, plus 2 corrected subsidiaries `20` and `10`), the account organizes 12 service blocks (`B01–B12`) across two near-mirror halves:

| Block              | Recorded reconstruction     | Notes                                                       |
| ------------------ | --------------------------- | ----------------------------------------------------------- |
| **State services** | `(800 + 700) + 500 = 2,000` | Cords 1–6 (`1,500`) + closing war/litter cord 25 (`500`)    |
| **Local services** | `(800 + 580) + 500 = 1,880` | Cords 7–21 (`1,380`, not `1,500`) + closing cord 26 (`500`) |
| **Tambo / other**  | `68 + 40 + 40 = 148`        | Cords 22–24 before the final `500 / 500` pair               |

Because comparing 26 Huánuco cords against 500 evaluable archaeological quipus requires **719,082 cord-to-cord comparisons** (and comparing catalog groups across the archive requires **1,864,008 group-to-group comparisons**), we built a transparent, reproducible analysis and 3D visualization pipeline.

**A structural match is evidence of compatibility, not a translation of a quipu's historical meaning.**

---

## Explainable Huánuco algorithm (`analysis/quipu/`)

Led by **Juan Aquino Espinoza** ([`analysis/quipu/`](analysis/quipu/README.md)), our primary analytical engine replaces black-box scoring with **15 interpretable similarities** in `[0, 1]`, each returning exact cord- or block-level evidence and its contribution to the final score.

```mermaid
flowchart LR
    S[("Open Quipu Medium<br/>588 records · NULL ≠ 0")]
    F["41 intrinsic features<br/>500 evaluable · 88 excluded"]
    M["Huánuco QU1001<br/>26 pendants · 12 blocks"]
    E["15 explainable similarities<br/>5 families · Σw = 9.75"]
    G["5,086 catalog groups<br/>1,864,008 comparisons"]
    V["React 3D Viewer<br/>588/588 models · Amplify"]

    S --> F --> E
    M --> E
    E --> G --> V

    classDef source fill:#F5EBDD,stroke:#A8481A,color:#30261F;
    classDef research fill:#E3EDD9,stroke:#2F5D46,color:#14271F;
    classDef display fill:#E5EEF3,stroke:#365D73,color:#182D39;
    class S,M source;
    class F,E,G research;
    class V display;
```

### Data discipline

- **Medium edition (`quipus.sqlite`, read-only):** 588 records (`quipu_id#record_index`), level-1 pendants only (`T, TPA, M, K, X` excluded; subsidiaries aggregated separately and never added to pendant values).
- **Missing is never zero (`NULL ≠ 0`):** missing knots stay `NaN`, break adjacency in equal-pair checks, and report blocks as lower bounds (`≥ x (n of m)`).
- **Quality gate (`C1`):** 88 records excluded (85 with `< 50 %` recorded values, 2 without pendants, 1 known duplicate `QU0468 = QU0137`) → **500 evaluable records** (323 strong at `≥ 80 %`).
- **Relative color only (`N1`):** colors are recoded by first appearance within each record (`A, B, C…`); absolute color codes are never compared across records.

### Five families of 15 explainable variables (`Σw = 9.75`)

1. **Value sequence** (`s_align` ±25 % direct/reverse Smith-Waterman, `s_align_rel`, `s_profile` 10-bin log10 U-shape, `s_pairs` homologous equal pairs, `s_halves` head balance + `500/500` closing pair).
2. **Service blocks** (`s_blocks12` optimal DP segmentation into `B01–B12`, plus `s_blocks7` and `s_blocks5` at half weight to avoid triple counting).
3. **Roundness** (`s_round` vector of multiples of 10, 20, 40, and 100 — Huánuco sits at the 99.6th corpus percentile for multiples of 20 and 40).
4. **Size & scale** (`s_total` near `k×1000` or `k×100`, `s_card` near 26 cords — penalizing giant records, `s_scale` log10 median & range).
5. **Relative color** (`s_color_bound` changes at block cuts, `s_seriation`, `s_cycle`; lowest weight `0.25` each).

### Key results, validation, and honest limits

- **Leading candidate:** **`QU0150 / KH0154`** (`UR1138 / AS138`, Ica; 35 pendants, 100 % values, total `4,354`) scores **`0.650`** of `1.000` (corpus median `0.460`, p75 `0.512`). It aligns **13 of 18 cords within ±25 % in model order** from `B03` (garrisons `160, 160` vs. `200, 200`) through weavers (`450` vs. `400`), herders (`220` vs. `240`), producers/hunters (`50, 50, 60, 40` vs. `40, 40, 60, 40`), to tambo (`84, 50, 45` vs. `68, 40, 40`). Compatibility is **partial and by stretches** — no record reproduces the full Huánuco model.
- **Validation (27 passing pytest tests):** self-score `1.000`; shuffling Huánuco 10 times drops all order variables (`s_align → 0.479`, `s_pairs → 0.384`, `s_halves → 0.318`) while leaving distribution variables at `1.000`; Murra's reading scores `0.923`; and the local aligner recovers **6 of 8 known published related pairs** (Puruchuco, duplicate `QU0137/QU0468`, Urton 2005) above 30 within-record shuffles (`p = 0.032`, 92nd–99th percentile vs. 300 random pairs).
- **Declared limitations:** optimal block segmentation has a measured **size bias** (`ρ = 0.687` with cord count; e.g., 287-cord `QU0120` scores `0.99` on blocks but `0.00` on cardinality and drops from #5 to #21 under order-only weights). A full within-record permutation null (`B ≥ 1,000`) across all 500 ranked records has **not yet been run**, so ranking positions are descriptive rather than statistically significant.
- **Group-to-group viewer export (`front_export.py`):** computes `combined_neighbors` for **5,086 eligible catalog groups** (**1,864,008 comparisons**, method `quipu-nivel1-s2-explicable-v1`) using five explainable distances (`order`, `pairs`, `round`, `scale`, `color`).

Read the full Spanish reports in [`docs/level-one/s1-reporte.md`](docs/level-one/s1-reporte.md), [`docs/level-one/s2-reporte.md`](docs/level-one/s2-reporte.md), and [`docs/level-one/diccionario-de-datos.md`](docs/level-one/diccionario-de-datos.md).

---

## Procedural 3D reconstruction (`analysis/reconstruction/` & `visualization/quipu_renderer/`)

Built with the Python standard library only (zero third-party dependencies):

- Reconstructs all **588** Open Quipu Large-edition records (`quipu-scene/0.2`) with **0 failures** and **52 unit tests**.
- Every cord, tie, knot turn, color band, and broken end carries a source ID and `measured` vs. `schematic` provenance label.
- Exports measured, schematic, printable, and illustrated 2D drawings (SVG/PNG) plus binary glTF (`.glb`) 3D models.

---

## Deploy and run the 3D viewer

### Live 100% AWS deployment (AWS Amplify + AWS Lambda)

- **3D Catalog (opens on #1 `QU0150 / KH0154`):** https://main.d2cqf1ir62zffl.amplifyapp.com/
- **Explainable Huánuco Ranking (15 variables, live weight sliders, sensitivity presets, cord alignment & `B01–B12` blocks):** https://main.d2cqf1ir62zffl.amplifyapp.com/#/huanuco

The repository includes [`amplify.yml`](amplify.yml) for **AWS Amplify** (automated Node build + React & timeline tests) and [`Dockerfile.lambda`](Dockerfile.lambda) (Python 3.12 + AWS Lambda Web Adapter, `RESPONSE_STREAM`, `/healthz`) for the serverless 3D & ranking API on **AWS Lambda**. See **[`docs/deploy-aws-amplify.md`](docs/deploy-aws-amplify.md)** for full commands.

### Run locally

```sh
# 1. Start the 3D catalog, Level 1 ranking, and group-similarity server (port 8766)
QUIPU_COMPACT_MESHES=1 python3 visualization/serve_3d.py --port 8766

# 2. Start the React 3D viewer (port 5173)
npm --prefix visualization/react-viewer ci
npm --prefix visualization/react-viewer run dev
```

Open `http://127.0.0.1:5173/#/QU0150_KH0154` (the #1 Level 1 candidate) or `http://127.0.0.1:5173/#/huanuco`.

---

## Reproduce analysis, tests, and paper

```sh
# Explainable Huánuco algorithm (Juan Aquino Espinoza) — 27 tests
python3 -m pip install -r analysis/quipu/requirements.txt
python3 -I -X utf8 analysis/quipu/build_features.py
python3 -I -X utf8 analysis/quipu/build_similarity.py
python3 -I -X utf8 analysis/quipu/front_export.py
python3 -I -X utf8 analysis/quipu/report_s2.py
python3 -m pytest analysis/quipu/tests -q

# 3D reconstruction library — 53 tests
python3 -m unittest discover -s analysis/reconstruction -p 'test_*.py'
python3 analysis/reconstruction/validate_corpus.py

# React viewer & 3D timeline — 24 Node tests + Vite build
npm --prefix visualization/react-viewer ci
npm --prefix visualization/react-viewer test
node --test "visualization/tests/*.test.js"
npm --prefix visualization/react-viewer run build

# Paper & bilingual pitch (LaTeX macros, figures, and tests)
python3 -m unittest discover -s presentation/tests
python3 presentation/build.py --no-pdf   # omit --no-pdf with Tectonic or XeLaTeX installed
```

Verify corpus integrity:

```sh
(cd dataset/raw/open-quipu && shasum -a 256 -c SHA256SUMS)
```

---

## Repository map

```text
hackaton-quipu-2026/
├── README.md                      Project overview, reproduction, and citation
├── LICENSE                        Apache License 2.0 (Team Coinage)
├── NOTICE                         Mandatory attribution & third-party notices (Apache-2.0 §4(d))
├── CITATION.cff                   Machine-readable citation metadata (GitHub Cite button)
├── amplify.yml                    AWS Amplify build & test specification
├── Dockerfile.lambda              Serverless AWS Lambda Container Image (Lambda Web Adapter)
├── Dockerfile                     Containerized 3D API + Caddy viewer server
├── analysis/
│   ├── quipu/                     Primary explainable Huánuco algorithm & 27 tests (Juan Aquino Espinoza)
│   └── reconstruction/            Procedural 2D/3D scene builder & 53 tests (stdlib only)
├── visualization/
│   ├── serve_3d.py                On-demand 3D catalog & JSON/glTF server (/healthz, optional CORS)
│   ├── quipu_renderer/            SVG, PNG, glTF renderer and standalone viewer
│   └── react-viewer/              React 19 + Vite 7 + Three.js interactive 3D viewer (16 tests)
├── presentation/                  Paper, bilingual pitch (EN/ES), scripts, snapshot & build tests
├── docs/
│   ├── deploy-aws-amplify.md      Step-by-step 100% AWS deployment guide (Amplify + Lambda + ECR)
│   ├── level-one/                 Spanish analytical reports (S1, S2, data dictionary, SVG chart)
│   ├── reference/                 Rules, Huánuco model, resources, and English translations
│   ├── research/                  Dated research and audit notes
│   └── decisions/                 Architecture and scientific decisions
├── archive/
│   └── legacy-approach-1/         Archived exploratory scripts from earlier hackathon iterations
└── dataset/
    ├── raw/open-quipu/            Pinned Open Quipu snapshot (rev. 00f56d77)
    ├── sources/guides/            Source PDFs and reference images
    └── processed/                 Tracked viewer inputs (visual-search.json, group-patterns.json, huanuco-ranking.json)
```

---

## How to cite

Click **"Cite this repository"** in GitHub's sidebar (powered by [`CITATION.cff`](CITATION.cff)), use the **Copy APA / Copy BibTeX** buttons in the live web app, or use:

**APA**

> Aquino Espinoza, J., Romero Diez, G. E., Felix Aponte, R. J., & Frisancho Mayorga, C. M. R. (2026). _Patterns in the Knots: Explainable Huánuco Similarity and Procedural 3D Reconstruction for Archaeological Quipus_ (Version 2.0.0) [Computer software]. Team Coinage, Global Quipu Hackathon 2026. https://github.com/gabrielromerod/hackaton-quipu-2026

**BibTeX**

```bibtex
@software{coinage_quipu_2026,
  author       = {Aquino Espinoza, Juan and Romero Diez, Gabriel Eduardo and Felix Aponte, Renzo Josimar and Frisancho Mayorga, Christian Maxim Ricardo},
  title        = {{Patterns in the Knots: Explainable Hu\'anuco Similarity and Procedural 3D Reconstruction for Archaeological Quipus}},
  year         = {2026},
  version      = {2.0.0},
  license      = {Apache-2.0},
  publisher    = {GitHub},
  url          = {https://github.com/gabrielromerod/hackaton-quipu-2026}
}
```

When citing the underlying archaeological data, please also cite the Open Khipu Repository v2.1.0:

> OKR Team. (2025). _The Open Khipu Repository_ (Version 2.1.0) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.18025748

---

## Team

| Member                                        | Main role                                                                                   | Connect                                                                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Juan Aquino Espinoza**                      | Primary explainable Huánuco similarity (`analysis/quipu/`), 15 variables, group export      | [LinkedIn](https://pe.linkedin.com/in/juan-aquino-espinoza-300319315) · [GitHub](https://github.com/Lavacacharles)          |
| **Gabriel Eduardo Romero Diez**               | Procedural reconstruction library, `quipu_renderer` (2D/3D/glTF), integration, deliverables | [LinkedIn](https://www.linkedin.com/in/gabriel-eduardo-romero-diez) · [GitHub](https://github.com/gabrielromerod)           |
| **Renzo Josimar Felix Aponte**                | React 3D viewer (`visualization/react-viewer/`) and evidence interface                      | [LinkedIn](https://pe.linkedin.com/in/renzo-josimar-felix-aponte-85b858352) · [GitHub](https://github.com/RenzoFelixAponte) |
| **Christian Maxim Ricardo Frisancho Mayorga** | 3D catalog integration, AWS Amplify + Lambda deployment, archived exploratory studies       | [LinkedIn](https://pe.linkedin.com/in/christian-frisancho-41198428b) · [GitHub](https://github.com/ChristianFrisancho)      |

---

## License, corpus use, and AI-use declaration

- **Code license & mandatory attribution:** All original code in this repository is released under the **[Apache License, Version 2.0](LICENSE)** (Copyright © 2026 Team Coinage). Under **Section 4(d)**, any redistribution or derivative work must include a readable copy of the attribution notices in **[`NOTICE`](NOTICE)** (and please cite [`CITATION.cff`](CITATION.cff) in research outputs).
- **Corpus use:** The pinned Open Quipu snapshot (`rev. 00f56d77`, derived from OKR v2.1.0, DOI `10.5281/zenodo.18025748`) and organizers' reference guides retain their original licenses and the [Global Quipu Hackathon 2026 data-use conditions](docs/reference/event-rules.md#8-intellectual-property-data-and-openness).
- **AI-use declaration:** AI coding assistants (Claude Code, OpenAI Codex, and Antigravity/Gemini) assisted with dataset profiling, literature synthesis, the explainable Level 1 similarity package (`analysis/quipu/`) and Spanish reports (`docs/level-one/`), the procedural 2D/3D reconstruction and rendering libraries (`analysis/reconstruction/`, `visualization/quipu_renderer/`), the React 3D viewer, AWS Amplify configuration, tests, paper, and bilingual pitch. Team Coinage reviewed, verified, and takes full responsibility for all code, numbers, and claims.

---

<div align="center">

**Follow the cords. Show the evidence.**

<sub>Global Quipu Hackathon 2026 · Team Coinage</sub>

</div>
