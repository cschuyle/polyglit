# Roadmap

## Maybe delete what's in cschuyle-private/

Moved out of the public copy; check whether anything still needs them, and delete them if not:

- `copy-moocho-data-for-local-dev.sh`: copies the Little Prince and language troves from a local
  moocho checkout into `fixtures/`. Its language copy targets `frontend/public/fixtures/languages/`
  (gitignored), while the committed language fixtures are in `fixtures/languages/`.
- `frontend-README.md` (was `frontend/README.md`) and `REACT.md` (was `frontend/REACT.md`): notes
  on the frontend; fold anything still useful into `docs/`.
