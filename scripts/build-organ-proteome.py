#!/usr/bin/env python3
"""Build category coverage from project exports and the published anatomy map."""
from collections import defaultdict
from datetime import date
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
PAIRS = DATA / "project-proteins"


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def build():
    # The site hashes the exact bytes served by Pages, including line endings.
    raw = subprocess.check_output(["git", "show", "HEAD:data/project-anatomy.json"], cwd=ROOT)
    anatomy = json.loads(raw)
    manifest = json.loads((PAIRS / "manifest.json").read_bytes())
    if manifest["schema"] != 2 or manifest["projects"].keys() != anatomy["projects"].keys():
        raise ValueError("Project exports and anatomical assignments do not match")

    projects = {}
    members = defaultdict(list)
    by_project = {}
    for pid, meta in sorted(manifest["projects"].items()):
        categories = anatomy["projects"][pid]["categories"]
        if not categories or len(set(categories)) != len(categories):
            raise ValueError(f"Missing or duplicate categories for {pid}")
        payload = (PAIRS / f"{pid}.json").read_bytes()
        if digest(payload) != meta["sha256"]:
            raise ValueError(f"Checksum mismatch for {pid}")
        data = json.loads(payload)
        source = data["source"]
        if (data["schema"] != 2 or data["project_id"] != pid or
                source["commit"] != manifest["source_commit"] or
                source["id_column"] != "Protein IDs" or source["gene_column"] != "Gene UniProt" or
                len(data["proteins"]) != meta["entries"]):
            raise ValueError(f"Unexpected identifier source for {pid}")

        genes = defaultdict(set)
        for pair in data["proteins"]:
            # Never assign all names of a protein group to every member.
            if not re.fullmatch(r"[A-Z0-9]+(?:-\d+)?", pair["u"]):
                raise ValueError(f"{pid}: ambiguous accession {pair['u']!r}")
            base = pair["u"].partition("-")[0]
            genes[base].update(x.strip() for x in pair["g"].split(";") if x.strip())
        by_project[pid] = genes
        projects[pid] = {"organs": categories, "file_n": len(genes), "source_rows": source["source_rows"]}
        for category in categories:
            members[category].append(pid)

    if members.keys() != anatomy["terms"].keys():
        raise ValueError("Category identifiers do not match the map")
    organs = {}
    for category, ids in sorted(members.items()):
        labels = defaultdict(set)
        contributors = defaultdict(list)
        for pid in ids:
            for base, names in by_project[pid].items():
                labels[base].update(names)
                contributors[base].append(pid)
        rows = [{"u": base, "g": "; ".join(sorted(names)), "p": contributors[base]}
                for base, names in sorted(labels.items())]
        organs[category] = {"project_ids": ids, "projects": len(ids), "unique": len(rows),
                            "with_uniprot": len(rows), "gene_only": 0, "proteins": rows}

    return {"v": 2, "built": date.today().isoformat(), "parsed_projects": len(projects),
            "source_commit": manifest["source_commit"], "anatomy_sha256": digest(raw),
            "scope": "complete_project_matrices", "gene_column": "Gene UniProt",
            "identifier_policy": "UniProt base accessions; names from Gene UniProt only.",
            "source_rows": sum(p["source_rows"] for p in projects.values()),
            "projects": projects, "organs": organs}


if __name__ == "__main__":
    index = build()
    raw = (json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
    packed = gzip.compress(raw, compresslevel=6, mtime=0)
    (DATA / "organ-proteome.json").write_bytes(raw)
    (DATA / "organ-proteome.json.gz").write_bytes(packed)
    print(len(index["projects"]), "projects,", len(index["organs"]), "categories,",
          sum(c["projects"] for c in index["organs"].values()), "memberships,",
          len(raw), "bytes,", len(packed), "compressed bytes")
