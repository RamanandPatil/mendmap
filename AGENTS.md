# MendMap project instructions

## Product
MendMap is a local-first household repair and warranty tracker. Prioritize
helping someone prepare a repair request from an incomplete item record.
Keep item identifiers, purchase details, saved support contacts, and warranty
dates together. The MVP also includes a repair timeline and a transparent
repair-versus-replace calculator. See [the MVP plan](docs/plan.md) for field
choices and warranty-status rules.

## Constraints
- Keep the first release small enough to ship within the challenge month.
- Offer manual entry first for every item field. Keep receipt and warranty
  import optional and keep confirmed values editable after saving.
- Store app data in the browser only. The planned receipt and warranty import
  reads a user-selected file on-device and saves only fields the user confirms.
  Accounts, a backend, analytics, remote document processing, and external
  integrations require a separately approved plan.
- Use fictional demo data only. Never commit secrets, credentials, or personal,
  employer, customer, or medical data.
- Explain calculator inputs and formulas. Do not present estimates as guarantees.
- Do not claim tests, user feedback, or research happened unless recorded evidence supports it.

## Engineering
- Use the existing React + TypeScript + Vite setup.
- Prefer small, focused changes and meaningful commits.
- Use semantic HTML, keyboard-accessible controls, responsive layouts, and
  readable contrast.
- Add tests as features are implemented and run the relevant project checks.
- Update the README and evidence pack when project behavior or lifecycle evidence changes.
