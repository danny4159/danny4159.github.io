# Daniel Kim — Academic Homepage

A responsive static homepage for [danny4159.github.io](https://danny4159.github.io).

## About, education, and CV

- The page follows **About me → Education → Publications → Contact**, with consistent section boundaries. Research interests are incorporated into the About prose.
- The Education section lists the integrated M.S./Ph.D. program at Yonsei University (September 2022–present) and the B.S. in Industrial & Information Systems Engineering at Soongsil University (March 2014–February 2020).
- The About section and sidebar link to the current [CV PDF](assets/cv/Daniel_Kim_CV.pdf).
- The editable [Word source](assets/cv/Daniel_Kim_CV.docx) is stored beside the PDF and versioned in this repository.
- The CV combines all six full papers under **Journal & Conference Papers**, in the same order as the homepage. **Conference Abstracts** contains seven ISMRM and seven ICMRI contributions. The homepage lists the seven ISMRM contributions under the same heading.

### Updating the CV

1. Edit [the Word source](assets/cv/Daniel_Kim_CV.docx), preserving the portrait and the document's existing styles.
2. Export it to PDF and replace [the published PDF](assets/cv/Daniel_Kim_CV.pdf).
3. Commit both files together. Keep these filenames stable so existing links continue to work.
4. If education or publication details changed, update `index.html` in the same commit.

The PDF is an exported copy; editing the Word file does not regenerate it automatically.

## Publications

- **Journal & Conference Papers (6):** AAAI 2027 (accepted), JBHI 2026, ECCV 2026, Scientific Reports 2026, WACV 2025, CMIG 2025.
- **Conference Abstracts (7):** ISMRM 2026 (2), 2025 (3), 2024 (1), 2023 (1).
- Entries are ordered by publication year, newest first. Daniel Kim's name is bold in every author list, without separate first-author and co-author sections.
- Every full paper has its own research figure. Four abstracts have figures; the three ISMRM 2025 entries retain text and Abstract links because their public pages do not expose figures.
- Click a figure to enlarge it, then use “Open full resolution” for the original. Escape or the close button dismisses the image viewer.
- The AAAI entry uses the author-supplied MIGS figure and remains **Accepted**, without a paper URL.
- The two starred WACV authors contributed equally, as indicated in the official paper and CV.

## Update and publish

Edit `index.html` for publication metadata, `styles.css` for layout, and `assets/figures/` for images. Commit changes to the repository's `main` branch. GitHub Pages publishes from `main` at the repository root when configured to deploy from a branch. No build tool or Jekyll template is required.

For manual installation, unzip the package and upload its **contents** to [the repository](https://github.com/danny4159/danny4159.github.io), preserving `assets/`. A connected GitHub workflow can commit the same files directly; a new ZIP upload is not required for each update.

## Figure sources

| Entry | Figure | Source |
| --- | --- | --- |
| AAAI 2027 · MIGS | Fig. 2 | Author-supplied image, December 2026 |
| JBHI 2026 · RbG | Proposed framework | Existing author-supplied manuscript figure |
| ECCV 2026 · DRIFT | Method overview | Existing author-supplied figure; [project](https://yoonseokchoi-ai.github.io/drift-eccv2026/) |
| Scientific Reports 2026 | Fig. 4 | [Publisher figure page](https://www.nature.com/articles/s41598-026-66007-0/figures/4) |
| WACV 2025 · RegistFormer | Fig. 2 | Existing original figure; [paper](https://openaccess.thecvf.com/content/WACV2025/html/Kim_Improving_Pelvic_MR-CT_Image_Alignment_with_Self-Supervised_Reference-Augmented_Pseudo-CT_Generation_WACV_2025_paper.html) |
| CMIG 2025 | Proposed framework | [Publisher graphic](https://ars.els-cdn.com/content/image/1-s2.0-S0895611125000151-gr2_lrg.jpg) for [the article](https://doi.org/10.1016/j.compmedimag.2025.102506) |
| ISMRM 2026 · Pseudo-TOF | Diffusion framework | Author-supplied image; [abstract](https://echo.ismrm.org/abstracts/view/d6255250-d34b-4255-8257-1728b0e4035c) |
| ISMRM 2026 · fMRI | Signal recovery framework | Author-supplied image; [abstract](https://echo.ismrm.org/abstracts/view/fdb90c06-a3f9-4307-ade7-769d49f020fe) |
| ISMRM 2024 · Meta-learning | Fig. 2 | Existing original figure; [abstract](https://archive.ismrm.org/2024/2234.html) |
| ISMRM 2023 · Lacune | Fig. 1 | Existing original figure; [abstract](https://archive.ismrm.org/2023/5041.html) |

The Scientific Reports Fig. 4 is reproduced unchanged from [Shazly et al.](https://doi.org/10.1038/s41598-026-66007-0), under [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/). All new figures are stored as supplied or downloaded, without changes to their content. CMIG uses its own paper's framework, replacing the earlier related ISMRM schematic.

The ISMRM 2023 and 2024 local enlarged-figure PDFs are retained. Existing impact-factor labels are unchanged from v4.
