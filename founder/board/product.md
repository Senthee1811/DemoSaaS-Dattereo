# Product lens
Score: 5 | Vote: FUND IF
## What is strong
- The integration model is simple to describe: point your app at SpendGuard's gateway instead of calling providers directly. That is close to a one-sentence pitch, and a developer can grasp the mental model in one sitting.
- It addresses a real, nameable gap — teams calling multiple AI providers with no single place to see, control, or forecast spend. The "first five minutes" (plug in BYOK keys, see unified usage across providers) has a plausible, tangible payoff.
- The team is validating with a free, invitation-only beta before asking for money — that is working experience-first rather than shipping everything at once and hoping, which the lens favors.

## What would kill it (the top 3, most dangerous first)
1. **The product sits in the critical path of every AI call the customer makes, and a core capability of that path — streaming (SSE) — is not yet supported.** This is not a missing nice-to-have; it is a seam in the one moment that matters most (the live call itself). The brief does not say what happens today when a customer's app expects a stream — silent failure, fallback, or simply "it doesn't work" are very different product risks, and which one it is isn't stated.
2. **The feature list reads as a list, not a single brilliant thing.** BYOK key management, budget enforcement, usage/cost analytics, cost attribution, anomaly detection, forecasting, and alerting/governance are named side by side with no stated hierarchy. The lens says focus means deciding what to cut; nothing in the brief says which one of these the product must nail first versus which are secondary.
3. **Security/audit hardening is explicitly still "in progress" for a product whose entire value proposition depends on being trusted with API keys and spend data in a developer's critical path.** This is exactly the kind of quality that shows up in the parts customers cannot see until something goes wrong — and by the lens's logic, a business that is not yet rigorous here is telling you where it will cut corners elsewhere.

## The questions I would ask the founder
- If you had to cut every feature except one, which one does this product have to do brilliantly to survive? What would you remove to get there?
- What exactly happens today, on the customer's screen, when their app tries to stream a response through the gateway?
- The gateway is now a single new point of failure between every customer app and every AI provider — what is the experience when the gateway itself is slow or down, and does the customer see that, or does it look like the AI model failed?
- What does the first five minutes of using this feel like in practice — not the pitch, but the actual screen a developer sees right after pointing their app at the gateway for the first time?
- Where in the handoff from "customer signs up" to "customer sees their first cost dashboard" does a human or a manual step currently have to intervene (given this is invite-only)?

## If FUND IF: the conditions
- State, in one sentence, the single capability this product must do better than anything else, and show a roadmap that cuts or visibly deprioritizes the rest until that one thing is proven.
- Close the streaming (SSE) gap, or at minimum define and surface clear, honest behavior for streaming customers, before expanding beta beyond invited testers who don't need it.
- Complete the security/audit hardening before any customer is asked to route production traffic (even BYOK, zero-dollar) through the gateway, since trust in exactly this is the product's whole premise.
