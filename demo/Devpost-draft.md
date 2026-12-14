# KitRelay

**Find a working screening kit across campus. If a part disappears, keep what still works.**

## Inspiration

A room is ready for a screening, but the single USB-C adapter has been lent out. The projector and speaker are still available. Should the organizer replace one accessory, change projectors or move the whole pickup route?

## What it does

KitRelay checks stock at a library, student union and photo club after the organizer chooses which desks to contact. It considers the entire loan window, including setup, pickup and return. It shows separate video and audio paths and gives each rejected item a reason.

A 30-person screening starts with a ¥90 kit. After a walk-in loan, a ¥95 repair preserves both main items and removes one pickup. A discounted direct-connect projector brings the cheaper alternative to ¥93. The organizer chooses whether saving two yuan is worth changing projectors. Each desk confirms its own demo reservation and returns a verifiable receipt.

## How we built it

The browser loads named networks and invokes read actions at the approved desk origins. A constrained adapter uses local Qwen inference for interpretation, prioritization and advice. TypeScript checks the original quote data, ranks feasible kits and explains the differences. Each desk uses a separate SQLite database. A request ID protects against duplicate deductions. If a reply is lost, the organizer can look up the original receipt.

## What was challenging

Three available items can still fail as a kit. A four-hour adapter cannot cover a 260-minute loan. A working speaker can survive a broken video path. A successful reservation at one desk must remain visible if another one is declined.

## Evidence and limits

The current evidence is a local browser demonstration with fictional campus inventory and no payment. The model, reference browser runtime, stock mutations, recovery checks and receipts ran locally. No participant outcomes or live university deployments are claimed. The solver can also run independently with the sample catalog and no model.

## Before publishing this draft

Add the tested public HTTPS URL, public repository and final video links. Replace local-only details with verified deployment facts. Confirm entrant eligibility, permissions, licenses and the entrant's own narration. Use [the trial instructions](../README.md) and [the competition rules](https://cognizant-agenticweb.devpost.com/rules). Do not publish this checklist as project copy.