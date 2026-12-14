# KitRelay constraint kit

Use Node 24 or later. Run `node --test demo.test.mjs` in this directory. The solver needs no package downloads, network, browser, private data or model.

```js
import {solve} from "./solver.ts"
import {catalog,keys,initial} from "./catalog.ts"

const offers = keys.flatMap(catalog)
const original = solve(offers, initial).options[0]
const current = offers.map(i => i.id === "PC-AD-01" ? {...i, stock:0, version:2} : i)
const repair = solve(current, initial, original)
console.log(repair.options[0].items.map(i => i.id))
```

## Contract

- `catalog.ts` defines the types, three pickup desks, nine sample records and default event. The date is a fixed Friday in Shanghai. Time is measured in minutes from midnight. A next-day return window can exceed 1440. The event occupies 18:00–22:00, plus travel. Each desk has a fixed pickup and return time.
- A quote includes site, ID with a desk-specific prefix, role, name, inputs, outputs, cable, seats, power, window, maximum loan minutes, fee in fen, available units, positive price/stock version and read time in milliseconds. Power means ANSI lumens for a projector and watts for a speaker. This fixture uses one physical unit per ID. Quote freshness, permission and matching to the request belong to the caller.
- `solve(offers, need, previous?, confirmedItems?)` verifies one projector, one speaker and at most one necessary adapter. Confirmed items stay locked and count once. Leave them empty for a new plan. The audio connection always uses the separate 3.5 mm jack. USB-C must carry video.
- Options include the selected items, total in fen, pickup stops, audio and video paths, kept main items, changed slots and disruption score. A rejected item has reasons. A null minimum means no compatible combination. With incomplete source coverage the minimum is local to the available quotes.
- The first selection prioritizes cost. Repairs penalize each main change by 3, each adapter change by 1, each extra stop by 0.8 and add half the fraction of budget consumed by a price increase. Zero budget requires a free kit. The price preference compares cost first. Stable ID order breaks final ties. These weights are design choices.
- See `expected.json` for six reproducible comparisons. Replacing an item within the same contract only changes the catalog. A new desk also needs a site key, unique ID prefix and pickup schedule. New connector families or a different travel model require rule changes.

This is a private review copy. The owner has yet to choose a distribution license.