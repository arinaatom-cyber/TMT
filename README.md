# TMT Atlas: A Human Tissue Proteomics Resource Revealing Highly Reproducible Cancer-Associated Changes

An interactive, organ-level map of **human TMT (Tandem Mass Tag) multiplex proteomics
projects**, curated from public repositories and rendered on an anatomically scaled
body. Each project is fully traceable: click any project to open a **dossier** that
shows *why it was included*, the *selection criteria*, the *study design*, the *cohort
that was collected*, the *main finding of the source article*, the *methods*, *data
caveats*, and *all source links* (database, PubMed, result files, spreadsheet row).

**Live site:** https://arinaatom-cyber.github.io/TMT/

## Associated manuscript

**TMT Atlas: A Human Tissue Proteomics Resource Revealing Highly Reproducible Cancer-Associated Changes**

Arina I. Gordeeva, Timofey M. Ivanov, Ekaterina M. Fafanova, Daniil Luppov, Andrew Garazha, Anton A. Buzdin.

**Keywords:** tandem mass tags; proteomics; data curation; cancer; multi-omics integration.

### Abstract

Public proteomics data generated with tandem mass tags and their proline-based variants are difficult to reuse because quantitative measurements often lack links to samples and experimental conditions. We developed TMT Atlas, a curated resource of 120 datasets from 93 publications, including 68 tissue datasets, and 35 cell line, 15 primary cell, and two mixed datasets. It covers 38 broad anatomical categories (31 named organs) and includes the Cancer Cell Line Encyclopedia collection of 375 cancer cell lines. Across 14,501 reported sample entries, we standardized 38 metadata fields and linked all 21,657 quantitative columns to annotation records; labeling channels were resolved for 95.39% of applicable columns. Harmonization identified 28,454 human UniProt Knowledgebase entries, including 17,725 reviewed Swiss-Prot entries (86.8% of the reference collection). We assessed scientific utility by comparing two independent colorectal cancer proteomic cohorts with three transcriptomic datasets across 4,964 shared genes. Tumor-to-non-tumor changes were strongly correlated between proteomic cohorts (Pearson r = 0.913; Spearman ρ = 0.895) and with ribonucleic acid sequencing from The Cancer Genome Atlas (r = 0.640 and 0.625). TMT Atlas supports reproducible cross-cohort and cross-omics analyses through publicly available data, annotations, and software.

**Version and access note:** The abstract below reproduces the current manuscript (Google tab v3TMT ATLAS, checked 30 November 2026). Its figures describe the manuscript collection, not a fresh count of the live website or a revalidation of the archived files. The 14,501 entries are reported sample entries, not unique patients. GitHub repository permissions and restricted Zenodo file access still apply.


---

## What this is

Quantitative proteomics increasingly relies on **isobaric TMT multiplexing** (TMT‑6/10/11
and TMTpro‑16/18) for deep, comparative profiling of tissues and cohorts. Datasets are
scattered across PRIDE, CPTAC/PDC, iProX and MassIVE with heterogeneous, free‑text
metadata, which makes it hard to answer simple questions such as *"which human TMT
proteomics cohorts exist for the kidney, and how large were they?"*

This atlas consolidates such projects into a single, queryable, reproducible resource:

- An **anatomically scaled SVG body** (drawn to a documented ~4.1 px/cm reference) where
  every organ is clickable and labeled.
- A **per‑organ catalogue** of projects with cancer/normal split, disease groups,
  sample types, patient/sample counts and quantified‑protein counts.
- A **per‑project dossier** that exposes the full provenance chain from raw repository
  metadata to the curated row used here.
- A **literature & sources** section and an **About** panel documenting the anatomical
  references and organ‑system classification (MSD/Merck Manual).

> ⚠️ **Scope & disclaimer.** This is a research/curation aid, not a clinical resource.
> Anatomical reference sizes are *central atlas values*, not diagnostic norms.

---

## Data at a glance

The current v3 manuscript reports **120 datasets from 93 publications** and **14,501 reported sample entries**. Overlapping cohorts and repeated measurements can be counted more than once; this is not a count of unique patients or independent specimens. These are manuscript figures, not a fresh calculation from the live website catalog. Donor counts must be interpreted per project rather than summed without deduplication.

The live web catalogue (`data/projects.csv`, 48 fields) and article Table S1 (38 fields) use different schemas. The archived release is the versioned reference for the accompanying manuscript; the live repository may change after a release.

**Zenodo archive (all versions):** https://doi.org/10.5281/zenodo.24014679

The published article deposit, https://doi.org/10.5281/zenodo.24109808, contains a CSV-only archive with 120 project folders (four CSV tables per project), shared CSV dictionaries and a registry; Tables S1–S3 as separate XLSX files; Supporting information as a PDF; Figure 1; the graphical abstract; and one general README. Common reproduction code, analysis-input bundles and a separate file manifest are not included in this deposit. Zenodo file access remains restricted; metadata are public.

Project data archives are being added incrementally to https://github.com/arinaatom-cyber/tmt-projects/tree/main/Projects. The Zenodo release is the complete, versioned reference for all 120 projects; the live GitHub upload is a separate ongoing process.

---

## How a reader uses it (5 → 10 seconds)

1. **Land on the map** — the headline states what the atlas is and the totals.
2. **Pick an organ** (click on the body or the system list on the left).
3. The right panel shows the organ’s **projects, cancer/normal split, disease groups,
   sample types, and Σ patients / Σ samples**.
4. **Click a project ID (or “Dossier”)** to open the full provenance card:
   - **Why it is in the atlas / selection criteria**
   - **Study design**
   - **What was collected (cohort)**
   - **Main finding of the article**
   - **Methods** (MS platform, TMT label, FDR, FASTA, modifications, normalization)
   - **Data caveats**
   - **Sources** — database page, PubMed article, result files, spreadsheet row.

---

## Repository layout

```
.
├── index.html                 # App shell, styles, modals
├── app.js                     # Data load, organ classification, rendering, dossier
├── proteins.js                # Protein-index badges / per-project protein view
├── data/
│   ├── projects.csv           # Master catalogue (one row per project / sub-cohort)
│   ├── organ-proteome.json    # Protein index built from result files
│   ├── project-stats.json     # Recomputed per-project statistics
│   └── project-cache/         # Cached repository metadata per accession
├── scripts/                   # Python/PowerShell build & QC utilities
├── discovery/                 # Static discovery sub-site (new-project monitoring)
├── METHODS.md                 # Inclusion criteria, sources, classification, QC
├── DATA_DICTIONARY.md         # Every column in projects.csv, defined
└── LICENSE
```

---

## Reproducibility

The site reads `data/projects.csv` directly (no build step required to view it).
Per‑organ counts are **unique project IDs per organ**; the app verifies this invariant
at load time. To re‑derive headline numbers locally:

```bash
python - <<'PY'
import csv, re
rows=[r for r in csv.DictReader(open('data/projects.csv',encoding='utf-8'))
      if r['Project ID'].strip()]
def pid(p):
    m=re.match(r'^(IPX\d+)\s*\((PXD\d+)\)',p,re.I); return m.group(2) if m else p.strip()
print('rows:',len(rows))
print('unique accessions:',len({pid(r['Project ID']) for r in rows}))
def num(x):
    try: return float(str(x).replace(',','')) 
    except: return 0
print('Σ patients:',int(sum(num(r['Patients / donors']) for r in rows)))
PY
```

Build/QC helpers live in `scripts/` (protein indexing, result‑file auditing, statistic
recomputation). See `data/PROTEOME-README.md` for the protein‑index pipeline.

---

## Local development

```bash
python -m http.server 8080
# then open http://localhost:8080
```

The UI defaults to **English** with a one‑click **EN/RU** toggle. Charts and all
on‑screen text use a single typeface (Inter) for visual consistency.

---

## Deployment (GitHub Pages)

1. Push to `main`.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch.**
3. Branch `main`, folder `/ (root)`.
4. Site serves at `https://<user>.github.io/TMT/`.

A data‑sync workflow is provided in `.github/workflows/`.

---

## Data sources & methodology

Project selection, organ classification, the keyword/substring matching logic and the
quality‑control checks are documented in **[`METHODS.md`](METHODS.md)**. Every column in
the catalogue is defined in **[`DATA_DICTIONARY.md`](DATA_DICTIONARY.md)**. Anatomical
references and the organ‑system classification (MSD/Merck Manual) are listed in the
site’s *Literature & sources* section and *About* panel.

---

## Citation

> Arina I. Gordeeva, Timofey M. Ivanov, Ekaterina M. Fafanova, Daniil Luppov, Andrew Garazha, Anton A. Buzdin. TMT Atlas: A Human Tissue Proteomics Resource Revealing Highly Reproducible Cancer-Associated Changes. Associated dataset release: https://doi.org/10.5281/zenodo.24109808 . Interactive resource: https://arinaatom-cyber.github.io/TMT/

## License

Code is released under the MIT License (see [`LICENSE`](LICENSE)). Curated metadata in
`data/projects.csv` aggregates publicly available repository records; the underlying
datasets remain under the licenses of their original repositories (PRIDE, CPTAC/PDC,
iProX, MassIVE) and publications.
