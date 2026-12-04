# Agency Validation Plan

Everything in `founder/panel/results.md` and `founder/status-update-2026-12-03.md` is a
**simulated** buyer panel — useful for finding objections cheaply, not a substitute for real
agency conversations. This is the plan to get the real version. Nothing here has been executed
yet; it is a plan to run, not a report of results.

## Why now

The simulated panel's buy rate moved from 20% (Dec 2) to 35% (Dec 3) specifically on the
agency/client-attribution pivot, and the dominant remaining objection (12 of 13 "no" reasons) is
narrow and specific: **"only Gemini is live-verified, and the other three providers are exactly
the ones I'd bet client invoices on."** That's a sharp, testable claim to bring to real agencies —
better than a vague "would you be interested" conversation.

## Target: 5-10 real agencies

Sourced from, in order of expected response rate:
1. Agencies in the "mid-size, dedicated AI/ML practice" segment — the simulated panel's strongest
   segment (71% buy rate, though explicitly flagged "thin" at n=7). These are the highest-value,
   highest-confidence targets to validate first.
2. Small dev agencies (2-10 people) already using more than one of OpenAI/Anthropic/Gemini/Groq
   across client projects — the segment with the most raw volume (45% of the assumed customer
   base per `founder/customer.json`) but the weakest simulated buy rate (11%), worth understanding
   directly rather than writing off from a simulation alone.
3. Freelancers/solo consultants billing multiple clients — smallest segment, but the "already
   burned once" and "billing-pain-driven" behavioral segments (see `founder/customer.json`) that
   show up across all size tiers are concentrated here.

## What to ask (semi-structured, not a survey)

1. **Provider mix**: Which of OpenAI/Anthropic/Gemini/Groq (or others) do you actually call across
   client projects? In what proportion?
2. **Monthly AI spend**: Roughly what does the agency spend across all client AI usage per month,
   and how does that vary client to client?
3. **Current billing practice**: How do you currently figure out what to charge each client for
   their share of AI usage? (Spreadsheet? Per-project API keys? Nothing — flat-rate billing?)
4. **Attribution pain, concretely**: Have you ever sent a client an AI usage number you weren't
   confident was right? Has a client ever disputed one?
5. **Budget control**: Do you currently have any way to stop a client's AI usage from exceeding
   what they've agreed to pay for, before it happens — or only find out after the provider bill
   arrives?
6. **MCP interest**: Do you or your team already use Claude Desktop or another MCP-compatible
   assistant day to day? Would querying client spend/budget status through it matter, or is this a
   "nice to have" you wouldn't actively use?
7. **Willingness to pilot**: Would you route one real (low-risk) client's AI traffic through a beta
   gateway today, given that only Gemini is independently verified live? What would need to be true
   for that answer to change?
8. **Adoption blockers, unprompted**: What's the actual reason you would NOT adopt this, in your
   own words — before suggesting any of the objections from `founder/customer.json`.
9. **Buying signal**: What would you need to see — not hear claimed — before you'd pay for this?

## Recording actual evidence

For each conversation, record: exact provider mix and spend range (not rounded to a persona),
verbatim quotes for the pain-point and blocker questions, and a plain yes/no/maybe on the pilot
question with their stated reason. Do not translate a polite "interesting, keep me posted" into a
"yes" — the simulated panel already modeled that exact failure mode as a reason to be skeptical of
soft interest (`founder/customer.json`'s "Hands-off adopter" segment).

## Success criteria for this validation round

- At least 3 of 5-10 agencies confirm the specific pain (a billing number they weren't confident
  in, or a client dispute) unprompted, not just when asked directly.
- At least 1 agency agrees to a real pilot (one project, real traffic) contingent on multi-provider
  live verification being completed — this becomes the first real design partner.
- A clear signal on whether the MCP capability is a genuine want or a "nice to have nobody asked
  for" — this determines whether MCP belongs in the beta pitch's headline or its footnotes.

## What this is not

Not a sales call. Not a pitch deck walkthrough. The goal is disconfirming evidence — if real
agencies don't recognize the pain the simulated panel described, that's more important to learn
now than a polite "sounds useful."
