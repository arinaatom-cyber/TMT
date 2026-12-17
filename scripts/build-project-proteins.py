#!/usr/bin/env python3
"""Export paired identifier fields from the committed GitHub project packages.

The source packages, quantitative columns and catalogue counts are read-only.
Rows with identical Protein IDs and Gene UniProt cells share one display entry. No
external identifier mapping, isoform collapsing or protein-group expansion occurs.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UNIPROT = re.compile(r"(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:-[0-9]+)?\Z")
EMPTY = {"", "nan", "na", "n/a", "none", "null", "not reported", "not available", "-"}


def git(repo: Path, *args: str) -> str:
    return subprocess.check_output(["git", "-c", f"safe.directory={repo.as_posix()}", "-C", str(repo), *args], text=True, timeout=60).strip()


def source_projects(catalogue: Path):
    with catalogue.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            pid = row["Project ID"].strip()
            match = re.match(r"^(IPX\d+)\s*\((PXD\d+)\)", pid, re.I)
            if match:
                pid = match[2]
            if not re.fullmatch(r"[A-Za-z0-9_-]+", pid):
                raise ValueError(f"Unexpected project identifier: {pid}")
            yield pid


def normalize_empty(value: str) -> str:
    value = value.strip()
    return "" if value.lower() in EMPTY else value


def read_pairs(archive: Path, pid: str):
    with zipfile.ZipFile(archive) as zipped:
        names = [n for n in zipped.namelist() if Path(n).name.lower() == f"{pid}_result.csv".lower()]
        if len(names) != 1:
            raise ValueError(f"{pid}: expected exactly one Result CSV, found {names}")
        member = names[0]
        unique, rows, blank, invalid = set(), 0, 0, []
        with zipped.open(member) as binary:
            reader = csv.reader(io.TextIOWrapper(binary, encoding="utf-8-sig", newline=""))
            header = next(reader, [])
            if any(header.count(c) != 1 for c in ("Protein IDs", "Gene UniProt")):
                raise ValueError(f"{pid}: missing or ambiguous Protein IDs / Gene UniProt columns")
            ui, gi = header.index("Protein IDs"), header.index("Gene UniProt")
            for row in reader:
                if not row:
                    continue
                rows += 1
                u, g = normalize_empty(row[ui]), normalize_empty(row[gi])
                if not u:
                    blank += 1
                    continue
                if not all(UNIPROT.fullmatch(token) for token in re.split(r"[;|\s]+", u)):
                    invalid.append({"row": rows + 1, "Protein IDs": u})
                unique.add((u, g))
        # Hash the precise CSV bytes for reproducibility, without retaining measurements.
        with zipped.open(member) as binary:
            digest = hashlib.file_digest(binary, "sha256").hexdigest()
    entries = [{"u": u, "g": g} for u, g in sorted(unique)]
    return entries, {"file": member, "sha256": digest, "source_rows": rows, "rows_without_uniprot": blank}, invalid


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-repo", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "data" / "project-proteins")
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    repo = args.source_repo.resolve()
    commit = git(repo, "rev-parse", "HEAD")
    tracked = {}
    for line in git(repo, "ls-tree", "-r", commit, "Projects").splitlines():
        info, path = line.split("\t", 1)
        tracked[path] = info.split()[2]
    projects = list(source_projects(ROOT / "data" / "projects.csv"))
    if len(projects) != len(set(projects)):
        raise ValueError("Duplicate catalogue project IDs")
    payloads, metadata, invalid = {}, {}, {}
    for i, pid in enumerate(projects, 1):
        print(f"Reading {pid} ({i}/{len(projects)})", flush=True)
        relative = f"Projects/{pid}/{pid}.zip"
        archive = repo / relative
        if relative not in tracked:
            raise ValueError(f"Source archive is not tracked: {relative}")
        blob = hashlib.sha1(b"blob " + str(archive.stat().st_size).encode() + b"\0")
        archive_sha256 = hashlib.sha256()
        with archive.open("rb") as binary:
            while chunk := binary.read(1024 * 1024):
                blob.update(chunk)
                archive_sha256.update(chunk)
        if blob.hexdigest() != tracked[relative]:
            pointer = git(repo, "show", f"{commit}:{relative}")
            expected = re.search(r"^oid sha256:([0-9a-f]{64})$", pointer, re.M)
            size = re.search(r"^size (\d+)$", pointer, re.M)
            if not pointer.startswith("version https://git-lfs.github.com/spec/v1") or not expected or not size or expected[1] != archive_sha256.hexdigest() or int(size[1]) != archive.stat().st_size:
                raise ValueError(f"Source differs from GitHub commit: {relative}")
        entries, source, errors = read_pairs(archive, pid)
        if errors:
            invalid[pid] = errors[:8]
        source.update({"repository": "arinaatom-cyber/tmt-projects", "commit": commit, "archive": relative, "archive_blob": tracked[relative], "archive_sha256": archive_sha256.hexdigest(), "id_column": "Protein IDs", "gene_column": "Gene UniProt"})
        payload = {"schema": 2, "project_id": pid, "source": source, "proteins": entries}
        encoded = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
        payloads[pid] = encoded
        metadata[pid] = {"file": f"{pid}.json", "sha256": hashlib.sha256(encoded).hexdigest(), "entries": len(entries), "with_uniprot": sum(bool(e["u"]) for e in entries), "gene_only": sum(not e["u"] for e in entries), "source_rows": source["source_rows"]}
        if i % 20 == 0:
            print(f"Checked {i}/{len(projects)} projects", flush=True)
    if invalid:
        raise ValueError("Non-UniProt values require review: " + json.dumps(invalid, ensure_ascii=True))
    manifest = {"schema": 2, "source_repository": "arinaatom-cyber/tmt-projects", "source_commit": commit, "policy": "Distinct Protein IDs and Gene UniProt pairs from Result rows with a UniProt ID. No external mapping or group expansion.", "projects": metadata}
    if not args.check_only:
        args.output.mkdir(parents=True, exist_ok=True)
        for pid, encoded in payloads.items():
            (args.output / f"{pid}.json").write_bytes(encoded)
        (args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"projects": len(projects), "source_commit": commit, "entries": sum(m["entries"] for m in metadata.values()), "gene_only": sum(m["gene_only"] for m in metadata.values()), "output_bytes": sum(map(len, payloads.values())), "written": not args.check_only}, ensure_ascii=True), flush=True)


if __name__ == "__main__":
    main()
