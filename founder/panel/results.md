# Buyer panel: SpendGuard AI (B2B SaaS: an AI gateway + per-client financial control layer for software agencies, not a consumer product)

**7 buy · 13 pass** (35% buy) out of 20 simulated buyers. Seed 558460, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

## By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Mid-size agency (10-40 people, dedicated AI/ML practice) | 7 | 71%  (thin) |
| Freelancer/solo consultant billing multiple clients for AI work | 4 | 25%  (thin) |
| Small dev agency (2-10 people, 3-15 active client projects) | 9 | 11% |

## By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Scaling faster than process | 2 | 100%  (thin) |
| Compliance/audit-driven | 2 | 50%  (thin) |
| Hands-off adopter | 2 | 50%  (thin) |
| DIY tinkerer | 3 | 33%  (thin) |
| Already burned once | 3 | 33%  (thin) |
| Billing-pain-driven | 5 | 20%  (thin) |
| Security-first skeptic | 3 | 0%  (thin) |

## By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $5,000 and up | 7 | 57%  (thin) |
| $2,000 to $5,000 | 9 | 33% |
| under $2,000 | 4 | 0%  (thin) |

## Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 12 | "My whole reason to want this is that I juggle OpenAI, Anthropic, Gemini and Groq across different clients, and you're telling me only Gemini has actually been proven live in production. The other three providers are exactly the ones I'd be betting client invoices on, so right now this is a single-provider tool wearing a multi-provider pitch." (P001) · "I'm not routing real client production traffic through a beta gateway when only one of the four providers my clients actually use has been proven to work live. If Gemini's the only thing verified end to end, this isn't ready for what I need it for." (P002) |
| need | 1 | "Right now we don't have enough AI client work to justify adopting a new tool just for attribution - I've got maybe 2-3 clients with real AI usage, so I'm still fine eyeballing it in my spreadsheet even if I've gotten it wrong once." (P013) |

## Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 5 | "I literally sent a client an AI invoice this week I wasn't sure was right, so per-client attribution plus a budget that's enforced before the call goes out, not just reported after, is exactly the hole in my process. It's free beta and BYOK, so trying it costs me nothing but setup time." (P006) · "It's free to try right now so there's no real risk in connecting one client through it, but I run OpenAI, Anthropic, Gemini and Groq across different client projects and only Gemini is actually proven in production here, so I can't call this a 'yes' for my whole book of clients yet, just a pilot on the one client where Gemini fits." (P007) |
| need | 2 | "I've had a key leak before and I never figured out which client actually owed what, so if a teammate says this fixes that I'll plug one project into the free beta and see what happens." (P004) · "I've already had a key leak across a client project and I'm hand-rolling attribution in a spreadsheet, so hard per-client budget enforcement plus clean invoicing is a real pain point this actually fixes, not a nice-to-have." (P020) |

## What would flip a no

- Get OpenAI, Anthropic and Groq live-verified in a real production gateway the same way Gemini is, and spell out exactly what a client's app experiences the moment their budget cap is hit.
- OpenAI, Anthropic and Groq all live-verified in production the same way Gemini is, plus some kind of uptime track record before I point real client traffic at it.
- Live production verification (not just 'built') on OpenAI and Anthropic specifically, plus some proof the per-client numbers survive a client's own audit or security questionnaire.
- Live production verification (not just 'built') of tenant isolation and budget enforcement across all four providers, plus a track record or third-party audit I can show skeptical clients, would get me to pilot it on one low-risk client project first.
- A real case study or even just a few weeks of my own usage showing OpenAI and Anthropic calls attributed and budget-capped correctly in production, not just 'built but pending verification.'
- Live production verification across OpenAI, Anthropic and Groq (not just Gemini), plus something concrete on key handling and isolation I can check myself, not just a claim.
- Seeing OpenAI, Anthropic and Groq actually live-verified in production, ideally with another agency like mine running real client traffic through it without incidents, before I'd move anything off direct provider calls.
- Seeing OpenAI and Anthropic actually live-verified through the real gateway, with a couple of agencies like mine running real client traffic through it for a month without a billing or isolation incident.
- If OpenAI and Anthropic support were fully live-verified in production (not just Gemini) and we had enough concurrent AI client projects that manual spreadsheet splitting actually hurt, I'd sign up for the beta to try it on one client first.
- All four providers (OpenAI, Anthropic, Gemini, Groq) live-verified in production with a real track record, plus enough multi-client AI work on my plate right now that per-client attribution actually saves me time instead of being one more account to manage.
- Live-verified OpenAI and Anthropic support in production (not just 'built'), plus a clear answer on what happens at the budget cap — graceful degradation or a warning before hard cutoff, not just a dead API call to the client's app.
- Show me OpenAI and Anthropic fully live-verified in production with the same tenant isolation proof, plus a clear answer on what you log or retain from the request path, and I'd pilot it with one low-risk client first.

Buyers say they would buy **0.9 times** in the first month on average.

20 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.
