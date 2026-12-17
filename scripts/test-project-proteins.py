"""Check that the website export preserves identifier pairing and source groups."""
import csv
import importlib.util
import io
from pathlib import Path
import tempfile
import sys
import unittest
import zipfile

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("builder", Path(__file__).with_name("build-project-proteins.py"))
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class PairTests(unittest.TestCase):
    def test_source_pairs_and_missing_values(self):
        table = io.StringIO(newline="")
        writer = csv.writer(table)
        writer.writerows([
            ["Gene", "Gene UniProt", "Protein IDs", "Gene HGNC"],
            ["A1BG", "DIFFERENT", "P04217", "99"],
            ["OTHER", "DIFFERENT", "P04217", "HGNC"],
            ["A1CF", "A1CF", "Q9NQ94-2", ""],
            ["RAW", "GROUP1;GROUP2", "P04217;Q9NQ94", "12"],
            ["UNMAPPED", "NO_ID", "", "8"],
            ["RAW", "", "P01023", "HGNC"],
            ["Not Reported", "", "NA", "1"],
        ])
        with tempfile.TemporaryDirectory() as tmp:
            archive = Path(tmp) / "TEST.zip"
            with zipfile.ZipFile(archive, "w") as zipped:
                zipped.writestr("TEST_result.csv", table.getvalue())
            pairs, source, errors = builder.read_pairs(archive, "TEST")
        self.assertFalse(errors)
        self.assertEqual(source["source_rows"], 7)
        self.assertEqual(source["rows_without_uniprot"], 2)
        self.assertEqual({(p["u"], p["g"]) for p in pairs}, {
            ("P04217", "DIFFERENT"), ("Q9NQ94-2", "A1CF"),
            ("P04217;Q9NQ94", "GROUP1;GROUP2"), ("P01023", "")
        })

    def test_gene_column_required(self):
        for header in ("Protein IDs,Gene,Gene HGNC", "Protein IDs,Gene UniProt,Gene UniProt"):
            with tempfile.TemporaryDirectory() as tmp:
                archive = Path(tmp) / "TEST.zip"
                with zipfile.ZipFile(archive, "w") as zipped:
                    zipped.writestr("TEST_result.csv", header + "\n")
                with self.assertRaisesRegex(ValueError, "Gene UniProt"):
                    builder.read_pairs(archive, "TEST")


if __name__ == "__main__":
    unittest.main()
