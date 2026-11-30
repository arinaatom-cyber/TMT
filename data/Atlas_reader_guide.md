# TMT Atlas: data files and dictionary

## Files in each project folder

| File | What it contains |
|------|------------------|
| `<ID>_summary.csv` | Study overview: counts, links, instrument, design (column A = field name, column B = value). |
| `<ID>_annotation.csv` | One row per measurement column in Result; several metrics may describe the same profile. |
| `<ID>_result.csv` | Protein rows with measurement columns; link each column to Annotation via **Column name**. |
| `<ID>_patients.csv` or `_samples.csv` | Patient-, specimen-, or profile-level records (when available); use the declared keys and roles, not a row count as a donor count. |
| `result_<ID>.xlsx` | Same tables in one workbook: **Summary**, **Annotation**, **Result**, **Samples**. |

Downloaded column titles are plain English and match the **Column header** column in the dictionary (`Protein IDs`, `Sample type`, `Case submitter ID`, …).

## Data dictionary (English)

| File | Role |
|------|------|
| **`Atlas_data_dictionary.csv`** | Site reader dictionary, including counting conventions and selected optional fields. |
| **`Atlas_data_dictionary.xlsx`** | Separate workbook edition with tabs per table type; this site-only revision does not update that workbook. |
| **`Atlas_projects_catalog_values.csv`** | Distinct values per column in the 120-row organ-map table (`projects.csv`). |
| **`Atlas_result_vocabulary.csv`** | Result-matrix header patterns and rare author-specific columns. |

### Excel tabs

| Tab | Covers (exact file / table) |
|-----|-----------------------------|
| **Summary** | Every row label in `<ID>_summary.csv` |
| **Annotation** | Every column in `<ID>_annotation.csv` |
| **Result** | Identifier columns in `<ID>_result.csv` + note on quantitative columns |
| **Patients** | Columns in `<ID>_patients.csv` / `<ID>_samples.csv` |
| **Workbook** | How `result_<ID>.xlsx` sheets map to the CSV files |
| **Master_table** | All **48** columns in `projects.csv` (headers spelled exactly as in the file) |
| **Glossary** | Controlled cell labels (`Not Reported`, `Log Ratio`, …) |
| **Sample_type** | Allowed **Sample type** values after Atlas harmonization |
| **TMT_science** | TMT chemistry, repositories, protein IDs |
| **Result_vocabulary** | Quantitative header suffixes and non-standard columns |

Each row: **Column header** | **Definition** | **Source** | **Example** (reference study **PDC000110** unless noted).

## How to read counts

**Displayed source and verification scope:** the map and Streamlit use cohort fields as reported in `projects.csv`, not values refreshed from current project Summary files. Legacy cohort overrides are disabled; only the audited protein metric may override its catalog value. Donor counts and units remain unverified, and catalog-to-Summary differences have not been automatically reconciled. Protein-count verification does not validate cohort counts, donor identities or donor units. The cohort definitions below describe intended units, not certification of the reported values.

**Columns are not profiles:** each Annotation row identifies one Result measurement column. Log Ratio and Unshared Log Ratio can represent two metrics for the same profile, not two specimens. Identify the profile through the sample/channel mapping; use **Quantitative columns** in Samples where available.

**Biological counts:** `Total Samples` / `Total biological samples` follow the project's biological-profile inclusion rules. Read **Record role** and **Included in atlas sample count** where supplied. Technical bridge/reference profiles can remain in Result while being excluded from these counts. The case/control bucket fields count profiles under the same documented convention, not people or all measurement columns.

**People:** `Patients / donors` counts documented unique individuals within the project. A donor may contribute several specimens or profiles; repeats, pools, technical references, and alternative metrics do not automatically add donors. Unknown donor counts are not automatically zero. Sums across projects are not deduplicated people.

**Protein counts:** the production headline metric behind `Proteins Quantified` / `UniProt proteins` is the number of unique **base UniProt IDs** selected using the first meaningful token of the first group. A full accession retains an isoform suffix; a base accession collapses it. Duplicate Result rows remain separate, but their accepted base ID counts once. IDs on rows without measurements are included: this is an identifier-presence count, not a count of numerically quantified proteins.

**Validation limits:** ID acceptance uses dictionary lookup first and a fallback accession-pattern check. It is not fully validated human-only filtering and does not prove species, source-ID provenance, or biological uniqueness. A separate quantified-only count would require an explicit choice of metric columns and missing/zero/nonfinite-value rules; the headline count does not apply that measurement gate. Missing measurements do not establish biological absence.

**Control categories:** `Control Healthy` and other Atlas buckets are counting categories. Non-tumor tissue is not synonymous with a healthy donor; neither a vehicle control nor an uninduced engineered model establishes donor health or absence of a genetic modification.

## Organ map

The interactive map and `data/projects.csv` list one row per project or analytically distinct sub-cohort (120 entries). Compare each entry with its project summary and inclusion notes; matching definitions alone do not prove that different file versions have synchronized counts. This documentation revision does not recalculate or change any scientific pack.

