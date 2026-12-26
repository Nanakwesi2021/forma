# FORMA

Interactive fashion shop: a full-length lookbook you can shop, orbiting footwear, bag, sandbox checkout, accounts and an admin with a visual lookbook editor.

```bash
npm install
npm run dev        # http://localhost:3000
```

The first run creates `.env.local` with random development secrets. The admin sign-in for `/admin` is in that file.

```bash
npm run check      # lint, types, unit tests and coverage
npm run test:e2e   # Playwright browser tests
```

Nothing here takes online payment. See `DEVELOPMENT_PROGRESS.md` for what is done and what is next.
