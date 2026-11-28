# Design

The app uses Next.js with TypeScript and a single page board.

1. The intake form collects request details and saves each request as a card.
2. Classification uses clear keyword rules for school, order, support, and general requests.
3. Priority scoring uses urgency first, then category, message signals, and waiting time.
4. Board columns match the four workflow states named in the requirements.
5. Reply templates stay short, calm, and ready to copy.
6. CSV import reads common columns and falls back to classification when category is missing.
7. CSV export includes the fields a small team needs for review outside the app.
8. Browser storage keeps the demo simple and avoids paid services.
