# UniProt identifiers and category coverage

## Project identifier tables

Project cards load `project-proteins/<Project ID>.json` on demand. Each entry
retains the `Protein IDs` and `Gene UniProt` cells from the same row of that project's
Result CSV inside its GitHub ZIP archive. Only rows with a UniProt ID are included.
Identical pairs are combined. Neither `Gene` nor `Gene HGNC` supplies missing names.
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
python scripts/build-organ-proteome.py
node scripts/test-project-proteins.cjs
python scripts/test-project-proteins.py
```

The project viewer includes search and pagination for all identifier pairs.
It does not read the category index described below.

## Category coverage index

The builder reads the project exports and checks their SHA-256 digests against
the manifest. Category assignments come from `HEAD:data/project-anatomy.json`.
Commit any intentional changes to that map before rebuilding. The site checks
the map digest before displaying coverage or comparing categories.

Each category contains the union of UniProt base accessions across complete
project matrices. For each accession, `u` is the ID without an isoform suffix,
`g` lists distinct names from `Gene UniProt` and `p` lists contributing projects.
The builder rejects ambiguous protein groups rather than assigning a gene name
to an individual group member. Both JSON and gzip files contain the same index.
