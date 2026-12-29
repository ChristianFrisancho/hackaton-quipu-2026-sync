# Presentation deliverables

Paper, bilingual 5-minute / 3-minute pitch, speaker scripts, and Git progress log for **Team Coinage** — centered on the explainable Level 1 Huánuco similarity framework ([`analysis/quipu/`](../analysis/quipu/README.md), Juan Aquino Espinoza) paired with the procedural 2D/3D reconstruction ([`analysis/reconstruction/`](../analysis/README.md#2-visual-reconstruction-reconstruction)) and React 3D viewer ([`visualization/react-viewer/`](../visualization/react-viewer/README.md)).

## Build

From the repository root:

```sh
python3 -m unittest discover -s presentation/tests   # verifies every LaTeX result macro
python3 presentation/build.py --no-pdf               # regenerates progress table, macros, and QU0150 figures
python3 presentation/build.py                        # also compiles paper.pdf, pitch-en.pdf, pitch-es.pdf into dist/
```

Requirements for PDF compilation: **Tectonic** (`brew install tectonic`) or **TeX Live / MiKTeX** with `latexmk` + `xelatex`, plus `rsvg-convert` (`apt install librsvg2-bin` / `brew install librsvg`) for drawing the `QU0150 / KH0154` corpus figures.

## Files

| Path                                        | Role                                                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `data/results-snapshot.json`                | Single source of truth for every figure in the paper and slides (verified against `analysis/quipu/` and `analysis/reconstruction/`)                          |
| `build.py`                                  | Converts `results-snapshot.json` into `generated/results.tex`, draws `QU0150 / KH0154` figures (`#6–33`), and compiles PDFs                                  |
| `paper/paper.tex` & `paper/approach-2.tex`  | Full technical paper covering Level 1 explainable similarity, group export (`front_export.py`), 3D reconstruction, limitations, Apache-2.0 license, `NOTICE` & `CITATION.cff` |
| `pitch/pitch-body.tex`                      | Shared bilingual slide deck (`\tr{English}{Spanish}`, 10 slides; `\cut` marks slides skipped in the 3-minute slot)                                           |
| `pitch/pitch-en.tex` & `pitch/pitch-es.tex` | English and Spanish Beamer entry points                                                                                                                      |
| `pitch/script-es.md` & `pitch/script-en.md` | 5-minute and 3-minute speaker scripts plus jury Q&A                                                                                                          |
| `progress/build_progress.py`                | Generates the commit-by-commit progress table from Git                                                                                                       |
| `tests/test_build.py`                       | Unit tests verifying macro formatting, engine selection, and that every `\R...` macro used in `.tex` files is defined                                        |
