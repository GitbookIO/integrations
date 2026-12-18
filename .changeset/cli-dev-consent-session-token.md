---
'@gitbook/cli': minor
---

`gitbook integration dev` asks for confirmation before opening a tunnel (`--yes` to skip it; refused in non-interactive environments without it), downloads a checksum-verified `cloudflared` on first use instead of at install, and only accepts requests carrying the session's token from GitBook. The session expires if the CLI stops without cleaning up, and `--tunnel-url` lets you bring your own tunnel.
