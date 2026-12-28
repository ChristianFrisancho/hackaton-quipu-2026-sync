"""Checks for presentation/build.py: macro names, number formatting, engine selection, and defined document macros.

Run from the repository root: ``python3 -m unittest discover -s presentation/tests``.
"""

import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
import build  # noqa: E402


class MacroNames(unittest.TestCase):
    def test_digits_are_spelled_out(self):
        self.assertEqual(build.macro_name(["level1", "top_score"]), "RLevelOneTopScore")
        self.assertEqual(build.macro_name(["level1", "size_rho", "blocks12"]), "RLevelOneSizeRhoBlocksOneTwo")

    def test_numbers(self):
        self.assertEqual(build.tex_number(52706), "52,706")
        self.assertEqual(build.tex_number(0.650), "0.65")
        self.assertEqual(build.tex_number(0.0001), "0.0001")
        self.assertEqual(build.tex_number("25 % a & b"), r"25 \% a \& b")

    def test_engine_selection(self):
        self.assertEqual(build.pick_engine("auto", which=lambda name: name == "tectonic"), "tectonic")
        self.assertEqual(build.pick_engine("auto", which=lambda name: name == "latexmk"), "latexmk")


class DocumentsUseDefinedMacros(unittest.TestCase):
    def test_every_result_macro_is_generated(self):
        text = build.results_macros()
        defined = set(re.findall(r"\\newcommand\{\\(R\w+)\}", text))
        self.assertIn("RLevelOneTopQuipu", defined)
        self.assertIn("RLevelOneContribBars", defined)
        self.assertIn("RLevelOneTopRows", defined)
        self.assertIn(r"\newcommand{\RLevelOneTopQuipu}{QU0150}", text)
        for doc in ("paper/paper.tex", "paper/approach-2.tex", "pitch/pitch-body.tex"):
            used = set(re.findall(r"\\(R[A-Z]\w*)", (HERE / doc).read_text(encoding="utf-8")))
            self.assertEqual(used - defined, set(), doc)


if __name__ == "__main__":
    unittest.main()
