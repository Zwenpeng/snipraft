# Contributing to Snipraft

Use Node.js 22 or 24 and npm. Run `npm ci`, `npm test`, `npm run build`, then `npm start`. Open the printed loopback URL. Rebuild after editing source.

Run `npm run smoke` with Chrome installed, or install Chromium using `npx playwright install chromium` and set the CI environment variable to true for the test. Screenshots and the demo ZIP go to the ignored `output/playwright` directory.

- Keep geometry, validation and brief generation pure in `src/model.js`.
- Use `src/media.js` for image I/O. Crop before scaling so neighboring pixels stay outside exports.
- Keep editor behavior in `src/app.js`, pointer controls in `src/ui.js` and the generated sample in `src/demo.js`.
- Avoid network requests, analytics and external assets. Keep the standalone build functional without a server.
- Add tests for the behavior you change. Check English, Chinese and narrow layouts for UI changes. Format JS and CSS with the repository's Prettier version.

Please use synthetic documents when reporting issues. A project JSON contains complete screenshots. If your change adds a bundled dependency, update THIRD_PARTY.md and verify its license. Contributions are under the MIT license.
