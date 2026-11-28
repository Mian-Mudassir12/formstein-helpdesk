# Formstein Helpdesk

Formstein Helpdesk is a small web app for teams that receive school requests, shop orders, and support messages in one busy stream. It brings those requests into one board, sorts each request, sets priority, and suggests the next reply.

## Features

1. Public intake form with name, contact, request type, urgency, and message.
2. Demo data for quick testing.
3. Rule based classification for School, Order, Support, and General requests.
4. Priority score from urgency, category, message signals, and waiting time.
5. Board view with New, In progress, Waiting, and Done columns.
6. Suggested replies on each card.
7. Reply templates for each category.
8. CSV import and CSV export.
9. Browser storage for local demo use.

## Run locally

Install dependencies with npm install. Start the app with npm run dev. Check types with npm run typecheck. Build the app with npm run build.

## CSV format

Use columns named name, contact, category, urgency, message, and status. Category, urgency, and status can be left blank. The app will classify the message and use safe defaults.

## Kiro use

The root .kiro folder contains specs, steering, and hooks. The specs describe the product and build tasks. The steering files keep the app small, calm, and honest. The hooks remind the builder to run checks after logic changes and before submission.
