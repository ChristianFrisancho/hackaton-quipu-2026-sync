# Level 1: explainable similarity to the Huánuco model

Compares every corpus record with the Huánuco reference model (QU1001), one variable at a time, and combines the results into an explainable score. It also generates the `combined_neighbors` lists in `dataset/processed/group-patterns.json`, which the 3D viewer reads. The ranking is descriptive: no statistical significance is claimed for it.

Imported from [Lavacacharles/Quipu-hackathon](https://github.com/Lavacacharles/Quipu-hackathon) (commit `3e957fc`), where this package lived in `src/quipu/`. Only paths changed. Code comments and the reports are in Spanish. Citations such as `05 §2.1`, `docs/kb/...` or `[D-12]` refer to the knowledge base in `docs/kb/` of that repository.

## Run

Requires Python 3.10 or later (checked with 3.12.3). From the repository root:

```sh
python -m pip install -r analysis/quipu/requirements.txt
python -I -X utf8 analysis/quipu/build_features.py
python -I -X utf8 analysis/quipu/build_similarity.py
python -I -X utf8 analysis/quipu/front_export.py
python -I -X utf8 analysis/quipu/report_s1.py
python -I -X utf8 analysis/quipu/report_s2.py
python -m pytest analysis/quipu/tests -q
```

Outputs go to `dataset/processed/level-one/`, which Git ignores. The export never overwrites the tracked `group-patterns.json`; copy `level-one/front/group-patterns.json` over it to publish a new version. The report scripts print their tables, and `report_s2.py` also redraws the figure in `docs/level-one/img/`.

## Files

| File                                       | Role                                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `io.py`                                    | Loads the Medium edition and the model, filters pendants, normalizes colors, flags quality    |
| `features.py`, `registry.py`               | Variables computed per record, and their metadata                                             |
| `similarity.py`                            | 15 similarities to the model, each with its evidence                                          |
| `scoring.py`                               | Weighted score, contribution of each variable, and eligibility gates                          |
| `build_features.py`, `build_similarity.py` | Write the feature, similarity and score tables                                                |
| `front_export.py`                          | Group-to-group neighbors (`group-patterns.json`) + `huanuco-ranking.json` (published in `dataset/processed/` and rendered in `#/huanuco`) |
| `report_s1.py`, `report_s2.py`             | Tables and figure for the reports                                                             |
| `fix_model_subsidiaries.py`, `model/`      | Model inputs: the original `cords.csv`, group spacing, and the corrected model                |
| `tests/`                                   | 27 tests                                                                                      |

`model/model_qu1001_cords.csv` differs from the supplied `cords.csv` in two values. The subsidiaries of cords 3 and 4 were swapped relative to the organizers' slide, so the team set them to 20 and 10. `fix_model_subsidiaries.py` makes that change.

## Reports (Spanish)

- [Session 1: variables per record](../../docs/level-one/s1-reporte.md)
- [Session 2: similarity, ranking, sensitivity and export](../../docs/level-one/s2-reporte.md)
- [Data dictionary](../../docs/level-one/diccionario-de-datos.md)
