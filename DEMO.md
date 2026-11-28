# Formstein Helpdesk — 3-minute demo script

Live app: https://formstein-helpdesk.vercel.app

This script follows the judge flow built into the app. Each step is timed so you can pace the demo without rushing. The Judge mode checklist on the page tracks your progress automatically.

---

## 0:00 — Open the app

Open https://formstein-helpdesk.vercel.app in a fresh browser tab.

**Say:** "Formstein Helpdesk is one board for school absence notes, shop orders, and support messages. No login, no backend — data lives in this browser. Let me show the full flow."

Point to the hero section: the stats bar shows zeros because nothing is loaded yet.

---

## 0:15 — Load demo data

Click **Try demo data** in the hero.

Six cards load across the four columns: two in New, two in In progress, one in Waiting, one in Done. The stats bar updates: 6 total, 2 high priority, 1 waiting, 1 done.

Scroll right to show all four columns on a narrow screen, or point to the horizontal scroll on mobile.

**Say:** "The board pre-fills with realistic names, contacts, and messages — a school absence, a mattress order, a blocked login, an office hours question."

The Judge mode checklist (below the hero) marks step 1 — **Load demo data** — with a green tick.

---

## 0:35 — Read a priority card

Point to Sara Malik's card at the top of the New column. Its score badge reads **100**.

**Say:** "Score 100 — the highest possible. The orange reason tag below the badges explains why: Urgent urgency, Support type, and two message keywords — 'blocked' and 'today'."

Point to Ayesha Khan's card below it (score 77) and show how her reason tag reads differently: "High urgency, School type, time keyword, waiting 1 hr."

**Say:** "Every score is explained in plain words. No black box."

---

## 1:00 — Add a new urgent request

Fill in the intake form on the right side of the page:

- **Name:** Test Judge
- **Contact:** judge@test.com
- **Request type:** Auto classify (leave as default)
- **Urgency:** Urgent
- **Message:** The login page shows an error and I am blocked. I cannot sign in today.

Click **Save request**.

The new card appears at the top of New (sorted by priority). Its category badge reads **Support** (auto-classified from the message). Its urgency badge reads **Urgent**. The reason tag shows: "Urgent urgency, Support type, time keyword, blocked keyword."

The Judge mode checklist marks step 2 — **Add a request** — and step 3 — **See category and priority reason** — both ticked.

**Say:** "Auto classify read the message, matched support keywords, and set the category without any manual selection."

---

## 1:30 — Copy a suggested reply

On the new Test Judge card, click **Copy suggested reply**.

The notice bar at the top of the board confirms: "Suggested reply copied."

The Judge mode checklist marks step 4 — **Copy a suggested reply** — ticked. All four steps are now green.

**Say:** "The reply is personalised to the first name and category — ready to paste into email or WhatsApp."

---

## 1:45 — Move a card across columns

On Sara Malik's card, click **Move next**. She moves from New to In progress.

On the Test Judge card, click **Waiting**. It moves to Waiting.

On any In progress card, click **Done**. It moves to Done and its score drops (the done penalty in the scoring rules).

**Say:** "Three buttons per card — Move next follows the natural workflow, Waiting parks it, Done closes it."

---

## 2:05 — Search and filter

Type **Sara** in the Search box. Only Sara Malik's card shows across all columns.

Clear the search. Open the **Category** dropdown and pick **Support**. Only Support cards show.

Reset to All.

**Say:** "Search works across name, contact, message, and status. The category filter stacks on top of it."

---

## 2:20 — Export CSV

Click **Export CSV** in the hero.

A file named `formstein-helpdesk.csv` downloads. The notice bar confirms: "CSV export ready. The file includes priority scores and suggested replies."

**Say:** "The export adds two extra columns — the priority score and the suggested reply — so the team can review outside the app."

---

## 2:35 — Refresh and storage

Refresh the browser tab (F5 or Cmd+R).

All cards are still on the board exactly as left.

**Say:** "Browser localStorage. No server, no database, works offline."

---

## 2:45 — Clear board

Click **Clear board** in the intake form.

A confirm dialog appears: "Clear the whole board? This removes saved requests from this browser."

Click **OK**.

The board empties. The stats reset to zero.

**Say:** "Destructive actions ask first."

---

## 2:55 — Built with Kiro

Scroll down to the **Built with Kiro** section.

**Say:** "Specs in `.kiro/specs/` drove the feature order. Steering files kept the UI simple and honest. Two agent hooks fire automatically — one reminds me to run typecheck whenever I save a logic file, another checks that tasks.md stays in sync whenever I update a spec."

---

## 3:00 — Done

**Say:** "One board, four columns, auto-classification, priority scoring with visible reasons, suggested replies, CSV in and out, and a full judge flow in three minutes."
