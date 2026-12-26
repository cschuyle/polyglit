# Roadmap

## Maybe delete what's in cschuyle-private/

Moved out of the public copy; check whether anything still needs them, and delete them if not:

- `copy-moocho-data-for-local-dev.sh`: copies the Little Prince and language troves from a local
  moocho checkout into `fixtures/`. Its language copy targets `frontend/public/fixtures/languages/`
  (gitignored), while the committed language fixtures are in `fixtures/languages/`.
- `frontend-README.md` (was `frontend/README.md`) and `REACT.md` (was `frontend/REACT.md`): notes
  on the frontend; fold anything still useful into `docs/`.

## Move GitHub Pages to carlschuyler/polyglit

After the public copy is published and deployed (`npm run deploy` pushes `gh-pages` there):

- Remove the custom domain from `cschuyle/polyglit`'s Pages settings.
- Set Pages on `carlschuyler/polyglit` to the `gh-pages` branch, with `lepetitprince.international`
  and HTTPS.
- If DNS has a CNAME to `cschuyle.github.io`, point it to `carlschuyler.github.io`.
- Then make `cschuyle/polyglit` private.
