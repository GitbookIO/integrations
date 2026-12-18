---
'@gitbook/cli': minor
---

`gitbook integration dev` asks for confirmation before opening a tunnel (`--yes` to skip it; refused in non-interactive environments without it), downloads a checksum-verified `cloudflared` on first use instead of at install, and only accepts requests carrying the session's token from GitBook. It asks when the session should end (15 minutes, 1 hour by default, or no expiry; `--expiry` sets it, up to 24h): the CLI stops at that time, and GitBook stops routing events to it even if the CLI was killed. `--tunnel-url` lets you bring your own tunnel.
