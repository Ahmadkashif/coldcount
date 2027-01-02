# Status

Coldcount, first version. Checked January 2, 2027. Port 5235.

## Tests
- Unit and API: 168 passed, 19 files.
- Browser: 18 passed, 9 journeys on laptop and phone.
- `npm audit`: 0 known problems.

## Acceptance criteria
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to printed report without help | Met | `tests/e2e/journey.spec.ts`, laptop and phone |
| 2 | Messy files read, unclear date or unit asked | Met on made-up files | `tests/unit/engine/read.test.ts`, browser test with a file that could be read two ways. No carrier's real file was tried |
| 3 | 40 hand-worked voyages, comparison published | Met | `npm run eval`: Coldcount 40, adding up cold hours 27, counting from the last red number 27 |
| 4 | Every schedule line counted, earliest finish with its reason | Met | `tests/unit/engine/count.test.ts`, container page |
| 5 | Over the limit restarts; a gap or jump gives two dates | Met | `tests/unit/engine/count.test.ts` |
| 6 | T107-e follows its own rule | Met | `count.test.ts` and `words.test.ts`. The page and report name 34 °F as the limit that breaks the count |
| 7 | Each rule shows source and check date, one dated file | Met | `rules/rules.json`, "The rules we count by", report |
| 8 | Ice bath readings correct the probes once | Met | `tests/api/containers.test.ts` |
| 9 | Second file joins, repeats counted once, disagreements listed | Met | `tests/api/containers.test.ts` |
| 10 | Correct, remove, history | Met | API and browser tests |
| 11 | Isolation for every address with an id | Met | `tests/api/isolation.test.ts` |
| 12 | axe WCAG 2.1 AA at 360 and 1280 px, no outside key | Met | Browser tests visit every page. All tests run without keys |

The 40 voyages and the program have the same author. They show that the program follows the rule as we read it, not that we read it right.

## Check before launch
- **The current USDA Treatment Manual.** The APHIS site refused our reader, so we stopped there. The schedule lines come from the printed 2009 Code of Federal Regulations and a copy of the May 2018 manual kept by an inspection firm. The product says so beside each schedule. A person must compare `rules/rules.json` with the manual in force.
- **One real probe file from each carrier** the first customers use, with their permission.
- **A treatment officer's or broker's view** of the two dates, and of how we count "each day or part of a day" in T107-e. We use the longer reading.

## Not proven
- No open data set of pulp temperatures with usable terms was found. Every file in the tests is made up.
- Stripe: the tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.
- Docker: the image was built and run on one computer, with the health check and the sample working. It was not deployed anywhere.
- No fruit desk has used it.

## Needs a lawyer
- `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and say so in the code.
- US patent 12,188,700 is about sending set point commands to a container's controller during cold treatment. Coldcount only reads files and never sends a command. The owner's lawyer should still read it.
- The words "not a treatment certificate".

## The owner must supply
Web address, mail server, contact address, Stripe keys and two prices ($149 and $449 a month), a lawyer's review, a trademark search for the name, and the three checks above.

## Notes on the tests
`tests/api/isolation.test.ts` also dates the containers before this month, because the trial holds three a month. `isolation-cases.ts` covers all the new tables.

## Sample workspace
Every screen has something in it: seven containers in different states, probe files, three reports to download, and history. `tests/api/sample.test.ts` checks this.

`tests/api/sample-facts.test.ts` holds the sample to what the trade knows:
- Each fruit and country has the schedule that we read for it, with the source in the test. Peru's grapes and blueberries use T107-a-1 with 15 days. Morocco's mandarins and Italy's kiwis use T107-a. South Africa's plums use T107-e.
- A ship reaches one port at one time, from one country.
- The officer decides on a working day, after the last reading. Weekends and federal holidays don't count.

The pairs of fruit and country come from the 2009 print of the rule and an APHIS bulletin of March 13, 2018. Someone should compare them with the manual in force, like the schedules.

## Share links
A link shows one container's count, chart and hours to an importer or broker. It hides notes and can be switched off. Sample containers can't be shared.

## Speed
Lighthouse 13 on the production build, on one computer that was busy with other work (about 24 jobs running on 16 cores). On desktop all pages score 100 for performance. On the phone setting, four runs of each page gave: home 81 to 89, how it works 74 to 95, pricing 71 to 92. The score fell with how busy the computer was, and the pages send little: 261 KB for the whole home page, with no pictures to load. Run it again on a quiet computer before quoting a phone score. Accessibility, best practices and search are 100 on each page.
