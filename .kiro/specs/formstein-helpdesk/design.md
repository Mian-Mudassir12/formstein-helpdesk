# Design

The app uses Next.js with TypeScript and a single-page board.

1. The intake form lives in a right-side drawer modal opened by the New request button. It is not visible by default so the board has full horizontal width.
2. The board uses a 4-column equal-width CSS grid on desktop. All four columns are always visible and never clipped.
3. Cards are compact. Each card shows: name + priority score, category chip + urgency chip + time, one truncated message line, priority reason tag, a toggle button that expands the suggested reply, and a row with one primary Copy reply button and a Move-to dropdown.
4. Classification uses clear keyword rules for School, Order, Support, and General requests.
5. Priority scoring uses urgency first, then category, message signals, and waiting time.
6. Reply templates live in a separate drawer modal opened from the toolbar. There is no duplicate templates section at the bottom of the page.
7. CSV import reads common columns and falls back to classification when category is missing.
8. CSV export includes the fields a small team needs for review outside the app.
9. Browser storage keeps the demo simple and avoids paid services.
10. Judge mode guides a fast test path: demo data, one added request, visible priority reason on a card, one copied reply.
11. Mobile columns use tabs at 390px. Only the active column is shown. No horizontal overflow.
12. Dark mode is toggled from the topbar and stored in localStorage.
13. All icons are inline SVG. No emoji are used in the UI.
14. All interactive elements have visible focus rings and 36px minimum height (44px for primary actions).
