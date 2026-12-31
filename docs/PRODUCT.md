# Coldcount: what it does and how we know it works

Folder name: p35-coldtreat. Rules checked December 31, 2026.

## Who it is for
The export or import desk at a fruit company that ships under in-transit cold treatment to the United States. They book ten to a few hundred containers a season. Second: their freight forwarder.

## The job
Fruit must stay at or below a set pulp temperature, on every probe, for a set number of days without a break. If one probe goes over, the days count again. The desk gets a file from the carrier, opens it in a spreadsheet and looks for red numbers. It is easy to miss what matters: will the count finish before the ship docks?

1. Open the sample, or sign up.
2. Add a container: number, fruit, origin, arrival, and the schedule on the import permit.
3. Load the carrier's file. Coldcount finds the date and probe columns, or asks.
4. See the count: when it started, what broke it, when it will finish, and days to spare before arrival. It checks every temperature line of the schedule, because a break on the 14-day line can still pass on the 18-day line.
5. See each hour an officer may question: a gap, a jump, or a missing probe. See both dates: if the officer accepts it, and if not.
6. Load the next file for the same container. Readings join up and old ones aren't counted twice.
7. Send the carrier a message with the exact hours. Send the importer or broker a link. Download the report and the hour list.
8. Record what the officer decided. History keeps every step.

## What it refuses
- Any destination but the United States. Japan, China, Korea, the EU and others have other rules. We say so.
- Schedules that depend on lychee, longan and sand pear lines (T107-h and T107-j), because the two printed versions we read don't agree.
- Fumigation, irradiation, warehouse cold rooms and ship holds.
- To say that a treatment passed. An officer decides that. We say "count complete".
- To choose the schedule. The import permit names it.

## Acceptance criteria
1. A new user goes from sign-up to a printed report without help, on a laptop and at 360 px.
2. Files with commas, semicolons or tabs, decimal commas, °C or °F, day-first or month-first dates, and heading lines are read. When the date order or unit is unclear the user is asked, never guessed for.
3. 40 hand-worked voyages give the hand-worked state, start and finish. The result is published beside two simple ways of checking.
4. Every line of the schedule is counted at the same time, and the earliest finish is shown with its reason.
5. A reading over the limit restarts the count on that line. A gap over 1 hour or a jump over 0.39 °C gives two dates: accepted and not accepted.
6. T107-e follows its own rule: start at 31 °F, a third of a day for each day over 31.5 °F, void over 34 °F.
7. Each rule shows its source link and the day we checked it. Rules sit in one dated file.
8. Ice-bath readings correct the probes, once. The report says whether they were used.
9. A second file joins the first. Repeated hours are not counted twice, and hours that disagree are listed.
10. Wrong files, details and decisions can be corrected or removed, and history shows it.
11. One workspace can't read or change another's containers, files, reports or links. Tests prove it for every address with an id.
12. Every page passes axe WCAG 2.1 AA at 360 and 1280 px. The full job works with no outside key.
