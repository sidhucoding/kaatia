# KaaTia, the React version

The same site as [sidhucoding/kaatia](https://github.com/sidhucoding/kaatia): same design, same words, same data, same accounts. Built with React 19, React Router and Vite.

## Try it
```
npm install
npm run build
npm run preview      # http://localhost:4173
```
`npm run dev` starts it for editing. The game library isn't in the repository: `node tools/build.mjs dist` makes it, with IGDB_CLIENT_ID and IGDB_CLIENT_SECRET set. The publish workflow does that by itself.

## What is where
- `src/App.jsx`: the pages, and moving between them without loading the site again. Each page's code is only fetched when it's opened.
- `src/components`: header, search, footer, cookie box, game card.
- `src/pages`: one file per page. All games, News and esports, Community, Feedback, Changelog, Terms, Privacy and Credits are written in React.
- `src/engine`: the site's data and game logic, word for word from the original. The pages in `src/engine/pages` (front page, arenas and duels, game page, profile, quiz, log in) still draw themselves with their original code. React opens and closes them, through `src/components/Engine.jsx`. They can be moved to React one at a time.
- `src/css`: the original style sheets, unchanged.

Accounts, reviews and lists live in the same Supabase project as the original site, so both show the same things. The database files are in the original repository, under `supabase/`.

## Publishing
`.github/workflows/publish.yml` builds, tests, publishes and rolls back by itself. A new repository needs the two IGDB secrets, and Pages set to "GitHub Actions". The addresses assume the site sits at the top of a domain, not in a folder such as `name.github.io/kaatia-react/`.
