# TMT Atlas: Human Proteomics Project Catalogue

TMT Atlas provides an anatomical catalogue of human TMT and TMTpro proteomics
datasets from PRIDE, PDC/CPTAC, iProX and MassIVE. Project descriptions link
quantitative measurements to biological material, study design and source publications.

[Organ map](https://arinaatom-cyber.github.io/TMT/) ·
[Project files](https://github.com/arinaatom-cyber/tmt-projects/tree/main/Projects) ·
[Zenodo release](https://doi.org/10.5281/zenodo.24109808)

## Scope

The catalogue contains **120 projects**. Eligible studies use human tissues,
primary cells or cell lines and TMT/TMTpro multiplexing with more than six channels.
Biological fluids and organoids are excluded. Full inclusion criteria are given
in [Methods](METHODS.md).

The collection covers **38 broad anatomical classes**, comprising **31 named
organs and seven broader structures**. The interactive map links the 120 projects
to **69 categories** through **228 project-category memberships**. These
categories include anatomical sites, tissues and cell models. A project can
appear in several categories. Category membership does not specify where
a specimen was collected.

## Using the atlas

Select an organ or category to view associated projects. Each project description
includes biological material, cohort composition, experimental design, findings,
methods, limitations and links to the source repository and publication.

Cohort counts follow Table S1. Samples, measurement profiles and donors are
distinct units. Counts cover the complete selected projects, not only samples
from the selected organ. Participants and samples may overlap across projects;
summed donor counts do not represent a deduplicated cohort. Donor totals have
not been independently verified.

## Protein search

Open **UniProt IDs and gene names** on a project card to search by accession
or gene name. The two columns correspond to `Protein IDs` and `Gene UniProt`
in the same row of the project Result table. The list retains isoform suffixes
and combines identical pairs. Rows without a UniProt ID are excluded. A missing
gene name is shown as *Not reported*. Search ignores case and lists exact
matches before partial matches.

Select **Load protein coverage** to search a category. Category totals and
comparisons count each UniProt base accession once, irrespective of isoform
or the number of contributing projects. They include the complete matrices of
all associated projects. Project filters do not restrict coverage to particular
samples or tissues. An accession need not have a quantitative value in every sample.

## Data access

Each project has a ZIP archive and a README describing its files. Project packages
are available in [GitHub Projects](https://github.com/arinaatom-cyber/tmt-projects/tree/main/Projects).
GitHub repository access is required.

The [Zenodo release](https://doi.org/10.5281/zenodo.24109808) contains category
archives, project tables, shared dictionaries, Tables S1-S3, supporting
information, Figures 1-9, supplementary Figures S1-S5, the graphical abstract
and supplementary source data. A project may occur in more than one category
archive; these copies are not independent studies or samples. Zenodo metadata
are public and file access is restricted.

[All Zenodo versions](https://doi.org/10.5281/zenodo.24014679)

## Methods and definitions

- [Methods](METHODS.md): selection criteria, anatomical classification and counting conventions.
- [Data dictionary](dictionary.html): definitions of project-table fields.
- [Catalogue field definitions](DATA_DICTIONARY.md).
- [Anatomical coverage](anatomical-coverage.html): categories and associated projects.

The anatomical diagrams and reference dimensions are for research navigation,
not clinical assessment. Sampling site, primary disease site and cell-line origin
are recorded separately.

## [Search archive](discovery/)

Search results from 10 August 2026.

## License

Website code is released under the [MIT License](LICENSE). Quantitative data,
annotations and other source-derived materials retain the terms of their original
repositories and publications. Access permission does not replace permission for reuse.
