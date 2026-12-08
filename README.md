# MendMap

A privacy-first household repair and warranty tracker.

MendMap is being designed for the moment a household item breaks. The first
planned workflow is to open the item, find a support contact, and have the
model number, purchase details, and recorded warranty end date ready when
asking for service. The current app is the generated Vite starter.

## Planned MVP
- Item list with upcoming warranty dates and a repair-request summary for each item
- “Enter details manually” is the default. Every item field can be entered and
  updated without a document. Only the item name is required to save.
- “Upload documents” is the second option. Choose a receipt or warranty PDF or
  image, then review and correct suggested values. Unreadable details leave
  empty fields available for typing. Existing entries are preserved unless
  the user chooses to replace them.
- Saved support phone, email, website, and direct chat or ticket link
- Repair log for the issue, affected part, ticket reference, and eventual outcome
- Transparent repair-versus-replace calculator
- Fictional demo data
- Browser-local storage and validated import/export

## Privacy
The planned app stores data in this browser only. It has no account or cloud
sync. Do not enter sensitive information into a public demo.

## Run locally
Install dependencies with `npm install`, then start the Vite development
server with `npm run dev`.

## Project evidence
The [Understand-stage evidence](docs/evidence-pack/README.md#understand)
records the washing-machine repair that informed this priority. The
[MVP plan](docs/plan.md) describes the proposed workflow and open questions.
