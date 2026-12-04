# Panel re-run, 2026-12-03 — supersedes the 2026-12-02 run for current status

**New pitch:** agency-only, client attribution/budgets as the headline, streaming and tenant
isolation now stated as resolved, with one explicit honest gap: only Gemini is live-verified in
production (OpenAI/Anthropic/Groq built but unverified).

**Result: 7 buy / 13 pass — 35% buy rate**, up from the 2026-12-02 run's 20% (4/20), and now
above the 25% bar `founder/summary.md` set. Seed 558460; see `founder/panel/results.md` for the
full breakdown.

## What moved and what didn't

- The two objections that dominated the old run (no streaming, unfinished security) are **gone**
  from this run's "why they pass" table entirely — not one buyer cited them.
- A single new objection replaced them almost completely: **12 of 13 no's cite the same thing**
  — only Gemini is live-verified, and these buyers' real client work spans all four providers.
  In their own words, several called it "a single-provider tool wearing a multi-provider pitch."
- The buy side moved too: of the 7 yeses, 5 are explicit pilots ("I'll try it on one client where
  Gemini fits," "one low-risk client first") rather than full adoption — the buy rate counts them
  as yes, but real revenue/usage from them would be partial, not full-book, until the other three
  providers are verified.
- Segment split: mid-size agencies with a dedicated AI/ML practice buy at 71% (small n=7); small
  2-10 person agencies buy at only 11% (n=9) — they're the segment most likely to only use 1-2
  providers total, so one unverified provider can sink the whole deal for them if it's the wrong
  one, or barely matter if it's the right one. Worth checking which provider mix small agencies
  actually run before assuming they're a worse-fit segment.
- Security-first skeptics: 0% buy (n=3) — unsurprising, this segment explicitly will not pilot
  anything without a third-party audit or real incident-free track record, which beta-stage live
  verification doesn't provide regardless of provider count.

## The one-line takeaway

Closing the streaming/security gap converted the panel from failing the bar to clearing it. The
single remaining blocker named by almost every "no" is narrow and concrete: live-verify OpenAI
and Anthropic (Groq a distant third in buyer mentions) through the real production gateway, the
same way Gemini already is. That is now the highest-leverage next engineering task, ahead of
pricing or distribution work, because it is the one objection repeated almost word-for-word
across nearly every buyer who passed.

## Next

`founder/panel/results.md` has full price answers from all 20 buyers for `/founder-pricing` once
you want to turn those into a range. Price still isn't set anywhere in the pitch, so
`/founder-cfo`'s unit-economics checks remain blocked until one exists.
