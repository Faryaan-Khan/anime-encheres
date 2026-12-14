# Security

## Reporting a problem

If you find a way to cheat, see another player's hidden card, open someone else's
profile or reach data you shouldn't, please don't post it in a public issue.
Report it privately with GitHub's **Report a vulnerability** button on the
[Security tab](https://github.com/Faryaan-Khan/anime-encheres/security), or through the
in-game feedback form.

You'll get an answer within a few days. Please give a reasonable time for a fix before
sharing details.

## What is in scope

- The website at https://anime-encheres.pages.dev
- The database functions in `supabase/` and the opponent Edge Function

Known limits (a recovery code is a bearer secret, rate limits are per device and
address, front-end code is public) are described in `docs/HANDOFF.md`.
