# Changelog

Releases go to prod (https://epilog.flyziyara.com) from `main`, and each one is
tagged `vX.Y.Z`. Database changes listed here were applied to prod (`public`)
before the app was deployed.

## v0.1.0 (2026-12-02)

The first release: sign-in, accounts and the database, ready for Phase 0.

- **Sign in with Google** using Google's own button. Google shows the site's
  address, not the Supabase project address.
- **Your account:** the first sign-in saves your time zone, so every Entry gets
  the right date. The signed-in page shows it.
- **Database (`001_init`):** Entries, Entry items, Chapters, Impact and
  corrections, with row level security so each person only reaches their own
  data. Original words can't be edited, and the database records whether the
  app or a connected AI saved each record. 16 checks passed on dev and prod.
- **Two environments:** dev (`dev` branch, `dev` schema) and prod (`main`,
  `public` schema) share one Supabase project and sign-in, with separate data.
  Dev shows a **Dev** badge; `npm run dev` shows **Local**.
- **Brand:** the Switch wordmark, icons and colours from the logo kit.
