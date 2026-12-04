# The pitch every buyer sees

SpendGuard AI is a gateway built for agencies that build AI features for multiple clients. You
point each client project's AI calls at it instead of calling OpenAI, Anthropic, Gemini or Groq
directly.

You keep and use your own provider API keys (BYOK): SpendGuard doesn't charge for the AI usage
itself, you still pay providers directly.

Every call is attributed to the exact client and project it came from, with usage and cost
broken out per client, so you can invoice each client accurately for their share. You can set a
hard budget per client that's enforced before a call goes out, not just reported afterward, so a
client's AI spend can't blow past what they agreed to pay for. It streams responses normally, so
it doesn't break a chat-style app's UX, and tenant isolation between clients has been verified so
one client's requests can't see another's data.

It's currently a free, invitation-only closed beta — no subscription price is set yet.

Honest gap right now: so far only one provider (Gemini) has been fully live-verified through the
real production gateway — OpenAI, Anthropic and Groq support is built but still pending the same
live verification, so treat multi-provider support as not yet proven in production.

You'd get it by invitation: sign up, connect your provider keys, set up your clients and their
budgets, and point each client project's AI calls at the gateway URL.
