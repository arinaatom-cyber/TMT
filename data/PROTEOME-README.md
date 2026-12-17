# organ-proteome.json

## Project identifier tables

Project cards load `project-proteins/<Project ID>.json` on demand. Each entry
retains the `Protein IDs` and `Gene` cells from the same row of that project's
Result CSV inside its GitHub ZIP archive. Exact duplicate pairs are combined.
Protein groups and isoform suffixes are preserved; no external mapping or
gene-based accession substitution is applied. Missing values remain empty.
These display entries are not a new count of quantified proteins or samples.
Catalogue counts remain those displayed from Table S1.

`project-proteins/manifest.json` identifies the source repository commit and
records checksums for the generated files. Each project file records its source
archive and Result CSV checksum. The builder verifies local archive bytes against
their committed Git blobs or Git LFS object checksums before export.

```powershell
python scripts/build-project-proteins.py --source-repo ../tmt-projects
node scripts/test-project-proteins.cjs
python scripts/test-project-proteins.py
```

The project viewer includes search and pagination for all identifier pairs.
It does not read the category index described below.

## Category coverage index

Precomputed protein index for the web atlas (no Excel parsing in the browser).

## Rebuild after updating `tmt-projects/Projects/`

```powershell
cd human-proteome-atlas
python scripts/build-organ-proteome.py
```

Requires: `pandas`, `openpyxl`, local clone `../tmt-projects/Projects/`.

## Format

- **organs** — per organ: unique proteins `{ u: UniProt, g: gene, p: [project IDs] }`
- **projects** — per PXD: sheet count, parsed file count, FASTA, Result Files name

## Sheet vs index

| Source | Meaning |
|--------|---------|
| `Proteins Quantified` (Google Sheet) | Author-reported count — shown on project cards |
| `organ-proteome.json` | Parsed IDs from result files — lists & organ compare |

Gene-only rows (Ensembl) can be mapped to UniProt via `data/id-map.csv`.
