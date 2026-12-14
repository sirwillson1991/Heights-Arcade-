# Heights Arcade

A web arcade for Heights church members: pick a username, play, and land on shared leaderboards.
Live at https://sirwillson1991.github.io/Heights-Arcade-/ (GitHub Pages, from the `main` branch).

- `index.html`: islands lobby, usernames, leaderboards, and the GAMES list
- `lobby.js`: draws the floating islands
- `games/`: one file per game (basketball, bowling, space, balloons, coffee, dragon, summit, lantern, skykeys)
- `config.js`: scoreboard connection (Supabase Project URL + publishable key; safe to be public)
- `supabase-setup.sql`: one-time database setup (paste into Supabase > SQL Editor > Run)
- `manifest.webmanifest`, `sw.js`, `icons/`: let people "Add to Home Screen" and open it like an app

Until `config.js` is filled in, scores save on each person's device only.

To remove a player: Supabase > Table Editor > `players` > delete the row (their scores go too).
