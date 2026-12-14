# Contributing

Thanks for your interest in Anime Auction Draft. This is a personal project with a single
maintainer, and the code is published under an all-rights-reserved [licence](LICENSE), so
the most useful contributions are ideas, bug reports and rating debates rather than code.

## Ways to help

- **Play and tell us what you think** in
  [Discussions](https://github.com/Faryaan-Khan/anime-encheres/discussions): strategy,
  new universes, game modes.
- **Report a bug** with the
  [bug report form](https://github.com/Faryaan-Khan/anime-encheres/issues/new/choose). Say
  which mode you were playing (one device, computer, private room or quick match), the
  language, and your browser and device.
- **Dispute a power rating** with the in-game feedback form, or in Discussions. The scale
  is explained in [docs/POWER_RATINGS.md](docs/POWER_RATINGS.md).
- **Security problems** (seeing a hidden card, cheating, reaching someone else's data)
  must be reported privately: see [SECURITY.md](SECURITY.md).

## Proposing a code change

Open an issue first and wait for the maintainer's go-ahead before writing code; pull
requests that arrive without one may be closed. By opening a pull request you agree that
your change may be used in this project under its licence.

If you have the go-ahead:

1. Read [docs/HANDOFF.md](docs/HANDOFF.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
2. Work on a branch and keep the pull request to one subject.
3. Run the checks before you push:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
4. Update the docs in `docs/` in the same commit as the code they describe.
5. Database changes go in a new numbered migration in `supabase/migrations/` that is safe
   to run twice (details in the handoff document).

Character pictures are not accepted through pull requests: they are added by the
maintainer only, with their source recorded in `src/assets/cards/CREDITS.md`.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
