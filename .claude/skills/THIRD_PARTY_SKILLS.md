# Third-party skills vendored into this project

These were copied in (not installed as Claude Code plugins, since `/plugin marketplace add` /
`/plugin install` are interactive CLI commands an agent can't run) per each project's own
documented file-copy install method. Both are MIT-licensed.

- **founder-board, founder-competitors, founder-consumer, founder-pricing, founder-offer,
  founder-cfo, founder-marketing, founder-brand, founder-ops, founder-launch, founder-plan**
  — from https://github.com/Jakeschincariol/founder-skill (MIT, © Jake Schincariol)
- **ponytail, ponytail-audit, ponytail-debt, ponytail-gain, ponytail-help, ponytail-review**
  — from https://github.com/DietrichGebert/ponytail (MIT, © Dietrich Gebert)

Note: this file-copy install gives the skill prompts and `/ponytail-*` / `/founder-*` commands,
but not ponytail's Claude Code "band" UI or lifecycle hooks — those require the real plugin
install (`/plugin marketplace add DietrichGebert/ponytail` then `/plugin install ponytail@ponytail`),
which only a human can run interactively.
