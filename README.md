# usage-band

Shows your Claude plan usage above the prompt in Claude Code: the 5-hour window and the weekly limit, each with a percentage, time until reset, and a thin progress line (orange, amber at 70%, red at 90%). All open sessions sync to the newest reading every few seconds.

## Install

At the prompt of a terminal session:

```
/plugin marketplace add LeonV1802/claude-usage-band
/plugin install usage-band@claude-usage-band
```

Pick the user scope when asked.

From a shell:

```
claude plugin marketplace add LeonV1802/claude-usage-band
claude plugin install usage-band@claude-usage-band
```

Then restart Claude: sessions that were already open don't pick up the plugin.

Works in the Claude desktop app (Code tab). Needs a Claude subscription: usage figures appear after Claude's first reply.
