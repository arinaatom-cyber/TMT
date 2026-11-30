# Data dictionary — `data/projects.csv` (short index)

> **Full dictionary:** [`data/Atlas_data_dictionary.csv`](data/Atlas_data_dictionary.csv) (English, 1:1 with file headers) · [Browse on site](dictionary.html) · [`Atlas_reader_guide.md`](data/Atlas_reader_guide.md)

One row = one project (or analytically distinct sub‑cohort). Columns are free‑text as
curated from repository metadata and publications unless noted. Fields surfaced in the
in‑app **project dossier** are marked ★.

## Identity & source

| Column | Description |
|---|---|
| `Database` | Source repository (PRIDE, CPTAC/PDC, IProX, MassIVE, …). ★ |
| `Project ID` | Canonical accession (`PXD…`, `PDC…`, `IPX… (PXD…)`, `MSV…`); PXD preferred when dual‑listed. May carry a sub‑cohort suffix. ★ |
| `PMID` | PubMed ID of the source article. ★ (links to PubMed) |
| `Title` | Title of the source publication. ★ |
| `URL` | Repository landing page for the deposit. ★ (DB link) |

## Cohort composition

The map and Streamlit use cohort fields as reported in `projects.csv`, not values refreshed from current project Summary files. Legacy cohort overrides are disabled; only the audited protein metric may override its catalog value. The definitions below describe intended units, not independently verified donor counts or units. Catalog-to-Summary differences remain unresolved; protein-count verification does not validate cohorts or donors.

| Column | Description |
|---|---|
| `Total Samples` | Biological profiles included in the project count under its documented inclusion rules; not the number of Result columns or unique donors. Technical/reference profiles may remain in Result without being counted here. ★ |
| `preCancer` | Count of pre‑cancerous / dysplastic samples (if reported). |
| `Case Cancer Untreated` | Profiles assigned to the Atlas untreated-case category; not a count of people or proof of tumor origin for every model. ★ |
| `Case Cancer Treated` | Profiles assigned to the Atlas treated-case category; interpret the actual intervention in the project metadata. ★ |
| `Control Healthy` | Profiles assigned to the Atlas control category; not proof of non-tumor histology or healthy-donor origin. ★ |
| `Healthy_treated` | Profiles assigned to the treated-control category; the label does not establish donor health. |
| `Patients / donors` | Documented unique individuals contributing included biological profiles within a project; not channels, cell lines, or a deduplicated total across projects. Unknown is not automatically zero. ★ |
| `Samples Original N` | Samples originally acquired. |
| `Samples Used N` | Reported samples/profiles retained for analysis; check project-specific units and technical-profile exclusions before equating this with `Total Samples`. ★ |

## Biological annotation

| Column | Description |
|---|---|
| `Tissue Cell Type Detailed` | Detailed free‑text tissue/cell description. |
| `Sample Type` | Normalised material type (Tissue, FFPE, LCM, Cell Lines, PBMC, Plasma, …). ★ |
| `Tissue` | Tissue as reported. |
| `Organ` | Original catalogue organ label. Current navigation uses exact-project metadata in `data/project-anatomy.json`; see `METHODS.md`, section 3. ★ |
| `Tumor Type` | Tumour type / disease as reported. ★ |
| `Cell Line Name` | Cell line(s) profiled, if applicable. |
| `Cell Line Cancer;Normal` | Cancer/normal status of cell lines. |
| `Cell Line Organ` | Organ of origin for cell lines. |
| `Tumor type for cell lines` | Tumour type for cell‑line panels. |
| `Tissue for cell lines` | Tissue of origin for cell lines. |
| `Disease` | Disease label. |
| `Disease Subtype` | Disease subtype / stratification. |

## Study description

| Column | Description |
|---|---|
| `Experimental Design` | Design summary (comparison structure, batches). ★ |
| `Short Description` | Abstract‑style summary of the study. ★ |
| `Main_Finding` | Key result of the source article. ★ |
| `Data_Caveats` | Known limitations / caveats for interpretation. ★ |

## Acquisition & quantification

| Column | Description |
|---|---|
| `Platform MS (Unified)` | Mass spectrometer / platform. ★ |
| `TMT Label (Unified)` | Normalised TMT label (e.g. `TMT 10-plex`, `TMTpro 16-plex`). ★ |
| `Proteins Quantified` | Legacy field name for the production count of unique **base UniProt IDs**, using the first meaningful token of the first group. Includes IDs on rows without measurements; not a count of measured proteins or Result rows. See counting conventions below. ★ |
| `TMT Channels Used` | Channel layout / sample‑to‑channel mapping. ★ |
| `TMT Channels Comparison` | Comparison structure across channels. |
| `TMT Additional Channels` | Bridge / reference channels. |
| `Normalization Strategy` | Normalisation method. ★ |
| `Z-Score Level` | Level at which z‑scoring was applied (if any). |
| `Z-Score Scope` | Scope of z‑scoring (within‑batch, global, …). |
| `FASTA (Unified)` | Sequence database used for searching. ★ |
| `FASTA Year` | Version/year of the FASTA. ★ |
| `Modifications` | Fixed/variable modifications. ★ |
| `FDR (Unified %)` | False discovery rate threshold. ★ |
| `Quantification_Format` | Reported quantitative value type (ratio, intensity, z‑score…). ★ |

## Files

| Column | Description |
|---|---|
| `Result Files` | Result file name(s) parsed for the protein index. ★ (GitHub results link) |

### Counting conventions

- **Measurement column:** one Result column for a specified metric, linked by `Column name` to Annotation. A single profile may have multiple columns, such as Log Ratio and Unshared Log Ratio.
- **Profile and person:** identify profiles from the project sample/channel mapping, not from the number of metric columns. Use `Record role` and `Included in atlas sample count` where supplied; a technical profile can remain in Result without entering the biological count. One donor may contribute several profiles.
- **Protein row and ID:** rows remain separate; the production headline count deduplicates accepted first-token IDs after collapsing isoform suffixes to **base** accessions. A **full** accession retains its suffix. Rows without measurements still contribute accepted IDs; the count is not restricted to numerically quantified rows.
- **ID validation limit:** acceptance uses dictionary lookup first, then a fallback accession-pattern check. This is not fully validated human-only filtering and does not prove species, source-ID provenance, or biological uniqueness. A missing ID is not evidence that the protein is absent.
- **Non-tumor and healthy:** adjacent non-tumor tissue, an uninduced engineered model, or a vehicle control does not by itself establish healthy-donor origin. Atlas count categories do not replace the actual material and intervention description.

---

### Normalisation rules applied by the app

- **TMT label** — `TMT-10-plex`, `TMT 10 plex` → `TMT 10-plex` (single bucket).
- **Sample type** — collapses variants (`Cell line/Cell lines` → `Cell Lines`, etc.).
- **Disease** — grouped to canonical labels (e.g. `NSCLC` → `Lung cancer`).
- **Accession** — `IPX… (PXD…)` → `PXD…`.

See `METHODS.md` for the full classification and QC logic.

