# Formstein Helpdesk

**Live app: https://formstein-helpdesk.vercel.app**

Small teams that handle school absence notes, furniture shop orders, and customer support messages in one place have no clean way to track, sort, and reply to them. Messages arrive by phone, email, and chat, mix together, and get missed. Formstein Helpdesk brings every request into one board, scores each one by priority, and suggests the next reply.

## What was built

- Public intake form: name, contact, request type, urgency, message.
- Automatic classification into School, Order, Support, or General.
- Priority score from urgency level, category, message keywords, and waiting time.
- Board view with New, In progress, Waiting, and Done columns.
- Priority reason tag on each card so the score is never a black box.
- Suggested reply on each card, ready to copy.
- Reply templates for each category.
- CSV import (name, contact, category, urgency, message, status columns).
- CSV export with priority scores and suggested replies included.
- Judge mode checklist to test the full flow in under three minutes.
- Browser storage so the demo works with no login and no backend.

## How it was built with Kiro

**Specs** in `.kiro/specs/formstein-helpdesk/` define the requirements, design decisions, and task list. The spec drove the order of work: intake form first, then classification, then priority scoring, then board, then CSV tools, then judge mode.

**Steering** files in `.kiro/steering/` kept the build focused. `product.md` kept the UI calm and honest. `tech.md` required TypeScript, local browser storage, and a passing production build before submission. `structure.md` defined where logic lives versus where UI lives.

**Hooks** in `.kiro/hooks/` automate quality checks during development. Two real agent hooks are active:

- `typecheck-on-logic-save.json` — fires on `PostFileSave` whenever `app/page.tsx` or `lib/helpdesk.ts` is saved. It prompts the agent to remind the developer to run `npm run typecheck` before committing.
- `spec-tasks-sync-check.json` — fires on `PostFileSave` whenever any file under `.kiro/specs/` is saved. It prompts the agent to compare the changed spec against `tasks.md` and report any requirement or design point that has no corresponding task.

Two earlier markdown notes (`spec-check.md`, `test-on-save.md`) remain as human-readable companions describing the intent behind each hook.

## Run locally

```
npm install
npm run dev
```

Type check:

```
npm run typecheck
```

Production build:

```
npm run build
```

The app runs at http://localhost:3000 with no environment variables or database required.

## CSV import format

Columns: `name`, `contact`, `category`, `urgency`, `message`, `status`

Category, urgency, and status can be left blank. The app classifies the message automatically and uses safe defaults.

## Judge test checklist (3 minutes)

See [DEMO.md](DEMO.md) for the full timed script.

1. Open https://formstein-helpdesk.vercel.app in a fresh browser tab.
2. Click **Try demo data**. Six requests load across the board columns. The Judge mode checklist marks step 1 done.
3. Fill in the intake form with name, contact, an urgent message like "The login page shows an error and I am blocked today", and urgency set to Urgent. Click **Save request**. The card appears in New with a high priority score and a priority reason tag.
4. On any card click **Copy suggested reply**. The Judge mode checklist marks step 4 done.
5. On a New card click **Move next**. The card moves to In progress.
6. Use the Search box to filter by name. Use the Category dropdown to filter by Support. Both work immediately.
7. Click **Export CSV**. A file downloads with priority and suggested reply columns.
8. Refresh the page. All cards are still on the board (browser storage).
9. Click **Clear board** and confirm. The board empties and the confirm dialog appears first.
10. All four Judge mode checklist steps ticked before clear: the demo flow is complete.

## License

MIT
