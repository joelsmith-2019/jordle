# Jordle

A browser word game built with React, TypeScript, and Vite. Play the daily five-letter puzzle, start an unlimited classic game, choose a word length and number of attempts, or send a friend a puzzle of your own. Use your keyboard or the on-screen keys.

## Run locally

Use Node.js 24.15 or a later 24.x release.

```sh
npm ci
npm start
```

Open [localhost:5173](http://localhost:5173). Run `npm test` for the test suite and `npm run build` for an optimized build in `dist/jordle/`.

## Game data

Daily puzzles follow the original word sequence and change at local midnight. Classic Unlimited shuffles 625 familiar five-letter answers, including the original 565 daily words. Each answer appears once per cycle during a page visit. The game serves its English dictionary with its own static assets. It only loads the dictionary when a guess or a custom game needs it. The word list and its license are included in the build from the [word-list package](https://github.com/sindresorhus/word-list).

Build Your Own links use hash routes. Existing links from the original game still open, including links with numeric settings encoded as strings. The word is encoded in the link so recipients can play without a server.

## GitHub Pages

Pull requests run tests and the production build. Pushes to `main` publish the tested files to the existing `gh-pages` branch. To rerun publication manually, use the Jordle workflow's **Run workflow** action or `npm run deploy` with an authenticated GitHub CLI.

Pages serves the root of `gh-pages`. The relative base URL and hash routes support both a project subpath and a custom domain. The build includes `public/CNAME` for `jordle.joelsmith.io`. For that address to resolve, the domain's DNS must point `jordle` to `joelsmith-2019.github.io`.
