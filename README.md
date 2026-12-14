# KitRelay

A film club needs a working projector, speaker and video adapter for one screening. Three campus desks manage their own demo stock. When an adapter disappears, the planner shows what can stay, how much each repair costs and where to collect the kit.

**Local prototype · Demo inventory · No real booking.** The kit is an English-language competition prototype. No account, paid service or personal model key is needed on the prepared machine. No public service has been deployed.

## Start on the prepared Windows machine

Double-click [启动KitRelay.cmd](./启动KitRelay.cmd) or run `node scripts/start.mjs` in the project directory. Open [the planner](http://127.0.0.1:4170/). The launcher checks the local model and four manifests. The service continues after the launcher window closes. Use PowerShell 7 and `./scripts/stop.ps1` to stop the project processes.

## Try the screening

1. Select **Try a 30-person screening**. Alternatively, enter “Plan a Friday screening for 30 people with a maximum budget of ¥100. My laptop supports USB-C video and has a headphone jack.” Review all fields. The demo uses Friday January 15, 2027 in Shanghai, even after that date.
2. Review what goes to each desk. Use **Allow & find my kit**. A full search returns a ¥45 classroom projector, ¥35 speaker and ¥10 adapter. Audio runs straight to the speaker. Open **Excluded items** to see why the four-hour adapter misses the return by 20 minutes.
3. Optional **Save plan** stores a local snapshot after review. Reloading requires a new stock check. A saved plan holds no inventory.
4. Allow pop-ups for this local planner. Use **Open Photo Club**, then **Simulate walk-in loan** and **Confirm change**. Return and select **Recheck availability**. The video path breaks. A ¥15 dock preserves both main items for ¥95 and cuts the route from three stops to two. A direct USB-C projector gives a second option at ¥100.
5. Reduce the backup price at the Photo Club and recheck. **Lowest price** now costs ¥93. **Fewest changes** keeps the original projector for ¥95. At ¥94 a locked original projector blocks both options until you unlock it.
6. Choose the ¥95 repair. Select **Review reservations**, then review each desk. Confirm ¥45 at Library Media and ¥50 at Student Union. Each receipt opens at its source. If a request times out, use **Check receipt**. An unknown outcome stays unresolved until a matching receipt is found.
7. **New demo** creates a separate session. This does not cancel reservations in the original session. Save any evidence before resetting. Real payments, personal student accounts and live campus inventories are outside this demo.

Try denying Photo Club from a new session. The two approved desks can still supply the ¥95 kit. Denying Student Union leaves no matching speaker.

## Run on a clean Windows x64 development machine

Use Node.js 24, npm, PowerShell 7, curl and about 1 GB of free space. Run the following in the project root on a drive with enough storage. Inspect the pinned downloads in [fetch-model.ps1](scripts/fetch-model.ps1) before use.

```powershell
New-Item -Type Directory -Force .cache | Out-Null
$env:TMP="$PWD\.cache"
$env:TEMP=$env:TMP
$env:npm_config_cache="$PWD\.cache\npm"
npm.cmd ci --ignore-scripts --no-fund --no-audit
./scripts/fetch-model.ps1
node scripts/start.mjs
```

The launcher uses a checksum-verified Qwen3 0.6B GGUF and a Windows CPU build of llama.cpp. The HTTP hub binds only to 127.0.0.1 on port 4170. The library, union and photo desks use 4171 through 4173. Port 18449 is the local model server. A fresh machine needs the initial downloads. The demo runs locally afterward.

## What runs where

- The hub publishes [the manifest](http://127.0.0.1:4170/agent-manifest.json), [network](http://127.0.0.1:4170/kitrelay_hub.network.json), [link map](http://127.0.0.1:4170/links.json) and [browser engine](http://127.0.0.1:4170/runtime/engine.js). Each desk publishes its own equivalent files. Resolved JSON is the HOCON source subset used here.
- The reference engine loads the top network, resolves allowed names and calls desk networks in the browser. Each approved desk exposes an official read bridge. A separate source window handles writes. The launcher serves four origins from one Node process with separate SQLite files.
- The browser provides a constrained chat adapter in [browser.ts](src/browser.ts). It schedules allowed tool calls, checks the declared origin and route, validates original action results and binds them to a random correlation ID. The local model interprets custom requests, prioritizes desks and ranks suggestions and explanations. The planner contacts every approved desk. Only the deterministic [solver](packages/kitrelay-constraint-kit/README.md) decides feasibility and price. There is no unrestricted model-driven write access.
- The hub proxy forwards bounded structured prompts to the local model. A custom request is sent to that model. Private notes stay in the tab. The desk receives a session ID, request correlation, date, desk time window and category. Write capabilities are handed over by origin-checked messages. They never appear in URLs.
- Session state and the most recent saved plan live in browser storage. The demo database retains session changes and receipts between restarts. No automatic expiry or account-based recovery is implemented. The shared loopback server is suitable for local demos only.

## Reproduce verification

Run `node --test test/core.test.mjs packages/kitrelay-constraint-kit/demo.test.mjs` and `npm.cmd run typecheck`. For browser tests set `KIT_BROWSER` to an installed Chromium-family executable. For local TLS use Python with cryptography, run `python -B scripts/tls.py`, then start `node server.mjs --tls` alongside the regular model. This uses self-signed test certificates on 8440–8443. Only the test browser ignores certificate errors.

```powershell
$env:REPEATS='3'
node test/engine.mjs
node test/browser.mjs
node test/resilience.mjs
$env:KIT_URL='http://127.0.0.1:4170'
node test/concurrent.mjs
```

The engine probe replaces only the UI entry point with the same browser adapter. The full browser test drives the shipped UI and delays one real reservation response after it commits. The resilience test injects explicit outages and invalid manifests. The concurrency test submits competing requests to the local demo. Results and screenshots are in [evidence](evidence/). See [desk integration](docs/desk-template.md), [third-party notices](docs/THIRD-PARTY.md) and [release status](docs/验收记录.md).

Public HTTPS hosting, public inference capacity, external usability testing, a distribution license, the entrant's own narration and final submission remain open.