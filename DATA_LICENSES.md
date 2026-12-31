# Data, fonts and code we use

| What | Where | Licence | Words of the licence |
|---|---|---|---|
| 7 CFR 305.6 and the 2009 print of 7 CFR 305.16 | Short facts with links in `rules/rules.json` | US government works, no copyright in the US | 17 U.S.C. 105(a): "Copyright protection under this title is not available for any work of the United States Government" |
| USDA Treatment Manual, May 2018 | Schedule lines in `rules/rules.json`. We read a copy on an inspection firm's site and link to it. No file is stored here | Same | Same |
| Carrier Transicold manual T-365 | One fact about how loggers record, with a link. No text copied | Facts aren't protected | |
| Commissioner font | `public/fonts/commissioner.woff2`, cut down to the letters we use | SIL Open Font License 1.1 | "The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves." Full text in `public/fonts/OFL.txt` |
| Containers, readings, ships and people in samples, tests and pictures | `src/product/seed.ts`, `src/product/demo.ts`, `src/engine/voyage.ts`, `eval/`, `tests/` | Made up for this product | |

We found no open set of reefer pulp readings that allows commercial use, so none is used.

**Code packages.** The same production packages as the shared kit, plus pdf-lib (MIT). Licences are MIT, Apache-2.0, ISC, BSD, 0BSD, MIT-0, MPL-2.0 (lightningcss), LGPL-3.0-or-later (the libvips library inside sharp, used unchanged) and CC-BY-4.0 (caniuse-lite data). No package is limited to non-commercial use.
