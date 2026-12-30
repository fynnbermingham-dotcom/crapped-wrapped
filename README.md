# Crapped Wrapped

A stool diary for the iPhone Home Screen. You match what you see to one of seven
drawings, lift the lid, and a gut score from 0 to 100 comes up out of the toilet.
After 60 logged days it looks for links with food and training.

No AI, no API and no account. The diary and the photos stay in the phone's browser
storage and never go to GitHub. The app is for curiosity and is not a medical test.

- `js/score.js` the score, `js/advice.js` tips and doctor warnings, `js/links.js` the link finder
- `js/importers.js` reads the backups of Chapsels (or its diary CSV) and Hoes!
- `js/store.js` IndexedDB storage and backup checks, `js/app.js` the screens
- `css/style.css` the look; all colours are variables at the top

There is no build step. Serve the folder with any static server, or open it with `#demo`
for an example diary that is never saved.

    npm test                # rules, link finder and importers
    node tests/e2e.mjs      # the app in an emulated iPhone, needs Playwright

A push to `main` runs the tests and publishes to GitHub Pages. Keep the address the same:
the diary belongs to it.

Fonts: Caprasimo and Outfit, both under the SIL Open Font License 1.1 (openfontlicense.org).
