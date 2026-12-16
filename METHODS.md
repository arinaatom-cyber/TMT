# Methods: selection, classification, and quality control

This document describes how projects enter the atlas, how they are mapped to organs, and
how the data are checked. It is the reference for the *"Why it is in the atlas /
selection criteria"* section shown in every project dossier.

## 1. Scope and inclusion criteria

A project is eligible for the catalogue when **all** of the following hold:

1. **Human** material: tissues, primary cells, or cell lines. Biological fluids
   and organoids are excluded.
2. **TMT / TMTpro isobaric multiplexing** was used for quantification
   with **more than six channels**: TMT 10-plex, TMT 11-plex, TMTpro 16-plex,
   or TMTpro 18-plex.
3. A **processed quantitative table at the protein or protein-group level** is
   available, with enough information to link its columns to experimental conditions.
4. The dataset is **deposited in a public repository** with a stable accession
   (PRIDE `PXD…`, CPTAC/PDC `PDC…`, iProX `IPX…`, or MassIVE `MSV…`).
5. **Sampling sites and biological materials** are documented in the curated
   metadata; unresolved anatomical assignments remain explicit.
6. Treated samples have an **appropriate control group**. A reference channel
   alone does not qualify as a control group.

Label-free, SILAC-only, non-human, and PTM-only datasets without global protein
measurements are out of scope. When a project includes both global protein and
PTM data, only its separate global-proteomics table is included. Pan-organ atlases
(e.g. GTEx‑style, ≥ 8 organs) are included and flagged with a `PAN‑ORGAN` badge.

### Accession handling and sub‑cohorts

When a dual‑listed accession exists (e.g. `IPX… (PXD…)`), the **PXD** identifier is
used as canonical. A small number of accessions are split into analytically distinct
**sub‑cohorts** (suffixes such as `_adult` / `_pediatric`, `_CL` / `_PC`,
`_BLAST` / `_LSC` …) so that each cohort’s metadata is faithful. This means the number
of catalogue **rows** (120) can be higher than the number of unique **accessions**
because of sub-cohorts. Per‑organ counts are reported as **unique catalogue project IDs per organ**.

## 2. Data sources

| Repository | Accession prefix | Role |
|---|---|---|
| PRIDE (EBI) | `PXD` | Primary ProteomeXchange deposits |
| CPTAC / PDC | `PDC` | Cancer cohort proteogenomics |
| iProX | `IPX` | Often dual‑listed with PXD |
| MassIVE | `MSV` | Additional ProteomeXchange deposits |

The [project catalogue](data/projects.csv) provides the study metadata and cohort
counts reported in Table S1. [Protein statistics](data/proteomics_stats.json)
and [PDC summary metadata](data/pdc-summary-overrides.json) provide supplementary
project information. [Anatomical metadata](data/project-anatomy.json) define the
navigation categories. Project annotations specify the units of measurement.

**Full reader dictionary (all pack columns and cell labels):** [`data/Atlas_data_dictionary.csv`](data/Atlas_data_dictionary.csv): browsable at [dictionary.html](https://arinaatom-cyber.github.io/TMT/dictionary.html). Short catalogue notes remain in `DATA_DICTIONARY.md`.

## 3. Anatomical classification

Anatomical categories are assigned to exact catalogue project identifiers,
including sub-cohort suffixes. Assignments are not inferred from tumour keywords
or anatomical proximity.

Measured material, collection site, primary disease site and cell-line origin
are recorded separately. The primary tumour site may differ from the collection
site. Cell-line origin does not establish that organ tissue was measured.
Unknown or conflicting assignments remain explicit.

Navigation includes anatomical sites, tissues and cell-model groups. Its category
count is **not a count of independent anatomical organs**. The original catalogue
field `Organ` is retained separately from the navigation assignments.

### Validation and interpretation limits

Consistency checks confirm that categories are defined, assignments are not
duplicated, and project identifiers agree between the catalogue and anatomical
metadata. These checks do not replace assessment of the original studies.
Project-level evidence and uncertainty accompany the assignments.

A project may appear under several navigation tags. Its full matrix is not split
into organ-specific samples by those tags; use the project's Annotation to select
the relevant measurement columns. Do not count repeated appearances as independent
studies or assume that every protein in a multi-site project was measured in every site.

Category protein coverage uses complete project matrices and is displayed only
for an index matched to the anatomical metadata version. It does not represent
a sample-filtered organ proteome. Version agreement does not establish
organ specificity.

## 4. Cancer vs normal

A row is classified **normal** only when no cancer keyword appears in the tumour type,
disease, or title fields (`carcinoma`, `cancer`, `tumor/tumour`, `sarcoma`,
`leukemia`, `lymphoma`, `melanoma`, `glioma/glioblastoma`, `metastasis`, …) **and** the
tumour type is empty/normal/healthy.

## 5. Patient and sample counts

Two distinct quantities are surfaced and must not be conflated:

- **Patients / donors**: biological individuals (0 for pure cell‑line studies).
- **Total samples**: analysed specimens. ⚠️ For some deposits this field reflects
  **TMT channels / files** rather than biological samples, so Σ‑sample totals are
  **approximate**. The dossier shows the raw values per project.

## 6. Quality control / audit

The catalogue is checked for:

- **Count invariant**: per‑organ count equals the number of unique project IDs mapped
  to that organ (verified in‑app at load).
- **Duplicate accessions**: no duplicate canonical IDs.
- **Field sanity**: flags `Total Samples = 0` with non‑zero patients, and
  `patients > samples` cases for manual review.
- **Source ↔ site parity**: the bundled `projects.csv` is aligned with curated Atlas packs (`*_summary.csv`).
- **Result‑file parity**: `scripts/` re‑derive protein counts from result files and
  compare against the reported `Proteins Quantified`.

Helper scripts: `scripts/recount-project-stats.py`, `scripts/audit-result-files.py`,
`scripts/verify-project-proteins.py`, `scripts/audit-proteome.py`.

## 7. Anatomical references

The body is drawn to scale from a documented adult female reference (≈165 cm,
~4.1 px/cm); male parameters are provided for comparison. Organ sizes/masses are
*central atlas references* (CAP organ‑weight tables, Radiopaedia/Radiology Key,
Cleveland Clinic/StatPearls, NLM Visible Human Project) and are **not** diagnostic
norms. Full citations are in the site’s *Literature & sources* section.
