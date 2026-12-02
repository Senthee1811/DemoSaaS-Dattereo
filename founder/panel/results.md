# Buyer panel: SpendGuard AI (B2B SaaS: an AI gateway + spend governance product, not a consumer product)

**4 buy · 16 pass** (20% buy) out of 20 simulated buyers. Seed 27012, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

## By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Software development agency (builds AI features for multiple clients) | 6 | 33%  (thin) |
| Growing SaaS company (adding AI features to an existing product) | 6 | 17%  (thin) |
| AI-powered startup (product built around LLM calls) | 8 | 12% |

## By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Already burned once | 4 | 50%  (thin) |
| Hands-off adopter | 2 | 50%  (thin) |
| Agency re-biller | 2 | 50%  (thin) |
| Compliance-driven | 3 | 0%  (thin) |
| DIY tinkerer | 4 | 0%  (thin) |
| Security-first skeptic | 3 | 0%  (thin) |
| Scaling faster than headcount | 2 | 0%  (thin) |

## By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| $5,000 to $7,000 | 6 | 33%  (thin) |
| under $5,000 | 6 | 17%  (thin) |
| $7,000 and up | 8 | 12% |

## Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 6 | "I like the idea of per-project budget caps and invoiceable usage, but this is an invite-only beta with no track record and no case study showing it actually saves money, so I'm not plugging my production AI traffic into it yet." (P001) · "The whole reason I'd even look at this is the audit trail for our SOC2 and client security questionnaires, and the pitch itself says that work isn't done yet, so right now it solves a problem I don't have (cost attribution) and skips the one I do (proving to auditors who touched what)." (P002) |
| need | 5 | "The whole reason I'd pay for this is the audit trail for SOC2 and client security questionnaires, and you're telling me that part isn't done yet. A cost-tracking gateway without a finished audit trail is just another spreadsheet with extra steps." (P005) · "My app streams responses to users, and you're telling me straight up that streaming isn't supported yet, so this would break the exact UX I can't afford to break. BYOK and per-project budget caps sound great on paper, but if I can't actually route my production traffic through it, there's nothing to buy yet." (P006) |
| quality | 3 | "My app streams responses to every client — that's basically the whole product — and you're telling me streaming isn't supported yet. That's not a minor gap, that's the thing I'd actually need it for, so right now this just doesn't fit how I ship." (P003) · "The second I read 'streaming responses aren't supported yet' I'm out — my app streams every AI response to users, so pointing my calls at this gateway today would just break the UX my customers already expect." (P013) |
| habit | 1 | "I already hacked together a wrapper script that tags every call with the client project and tells me the cost breakdown, so a gateway that does the same thing isn't solving a problem I still have." (P007) |
| timing | 1 | "My app streams responses to users and they straight up say SSE isn't supported yet, so this would break the one thing my product depends on. Pair that with 'security hardening still in progress' and there's no way I'm pointing production provider keys at it right now." (P010) |

## Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |
| need | 4 | "Finance pings me every month about why the OpenAI or Anthropic bill jumped, and this is literally built to stop that before it happens, not just report it after the fact. It's free right now, so trying it on one project costs me nothing but time." (P004) · "I'm literally already hand-rolling a spreadsheet to split API costs across clients, so per-project attribution and budget caps solve a real pain, and it's free beta invite so there's no real cost to trying it." (P015) |

## What would flip a no

- A finished SOC2-ready audit trail, a couple of real customer case studies with actual dollar savings, and streaming support so it works with our real traffic.
- A finished, documented audit trail (who called what, when, with which key) that I could actually hand to an auditor or a client's security team, plus streaming support so I'm not blocked from pointing production traffic at it.
- Shipping streaming support and finishing the audit trail — once it can actually sit in front of my production app without breaking the UX, I'd try it.
- Ship the completed, documented audit trail (and SSE support, since my app streams) and let me see it pass an actual SOC2-style review before I point real traffic at it.
- Ship streaming support (and finish the audit/security hardening) so I can point my actual production calls at it without degrading the UX.
- Ship streaming support and a finished audit trail, then show me it catches something my own script misses — otherwise it's just my spreadsheet with a prettier UI.
- If it supported streaming and a client actually disputed one of my invoices because my own tracking was wrong, I'd reconsider — until then my spreadsheet is good enough.
- A finished, independently verified security and audit hardening pass, plus a track record of other agencies running real client traffic through it without incident for a few months.
- Ship streaming support and finish (and publish) the security/audit hardening with some real track record behind it, then I'd pilot it on a non-critical project first.
- If it supported SSE streaming and had the audit/security work finished, plus one of our clients actually disputed an invoice because my spreadsheet split was wrong — that would make the pain real enough to switch.
- A finished, documented security/audit story (how keys are stored and isolated, who can see them, a completed audit trail) plus SSE streaming support, since our product streams AI responses and this can't touch that traffic today anyway.
- Ship SSE/streaming support (and finish the security/audit hardening, since I invoice clients and need a clean trail) — then I'd actually try routing a project through it.

Buyers say they would buy **1.0 times** in the first month on average.

20 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.
