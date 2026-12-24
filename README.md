# Trading bot phone app

A Home Screen web app for a paper-trading bot. It holds no keys, account data or results.
Each phone needs its own GitHub token, limited to the bot's private repository
(Contents: read, Actions: read and write). The token is kept on the phone and sent only to GitHub.

GitHub Pages serves the `gh-pages` branch. To publish an update, push the same commit to both:
`git push origin main main:gh-pages`
