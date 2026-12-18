---
'@gitbook/cli': minor
---

`gitbook integration dev` asks for confirmation before opening a tunnel (`--yes` to skip it; refused in non-interactive environments without it), downloads a checksum-verified `cloudflared` on first use instead of at install, and encrypts the traffic through the tunnel: GitBook encrypts every request with a key only this session holds (AES-256-GCM), the local dev server rejects any request it can't decrypt or that is replayed, and its responses are encrypted too, so the tunnel provider can't read or alter either. It asks when the session should end (15 minutes, 1 hour by default, or no expiry; `--expiry` sets it, up to 24h): the CLI stops at that time, and GitBook stops routing events to it even if the CLI was killed. `--tunnel-url` lets you bring your own tunnel.
