# The pitch every buyer sees

SpendGuard AI is a gateway you put in front of OpenAI, Anthropic, Gemini, and Groq — you point
your app's AI calls at it instead of calling providers directly.

You keep and use your own provider API keys (BYOK): SpendGuard doesn't charge for the AI usage
itself, you still pay OpenAI/Anthropic/etc. directly.

Every call is attributed to the project or client it came from, with usage and cost broken out
per project, so you can invoice a client accurately for their share. A budget limit set per
project is enforced before a call goes out, not just reported afterward.

It's currently a free, invitation-only closed beta — no subscription price is set yet.

Honest gaps right now: streaming responses (SSE) aren't supported yet, and some security/audit
hardening work is still in progress — so it isn't recommended today for an app whose production
traffic streams responses, or that needs a completed compliance audit trail.

You'd get it by invitation: sign up, connect your provider keys, and point your app's AI calls at
the gateway URL.
