# HEXANOVA website

```sh
npm install
npm run dev         # http://localhost:3000
npm test            # rules behind the simulations
npm run build       # static site in out/
npm run preview     # serves out/ on http://localhost:4173
```

The support table is read from the README one folder up. The laptop's light is baked into `app/textures.css` by `scripts/textures.mjs`.

## Publish

**GitHub Pages:** push to `main`, then choose Settings > Pages > Source > GitHub Actions once. The workflow fills in the repository link and the install command by itself.

**Vercel:** set the root directory to `web`, turn on "Include files outside the root directory", and set the variables below.

| Variable | Example | Effect |
| --- | --- | --- |
| `NEXT_PUBLIC_REPO_URL` | `https://github.com/you/hexanova` | Shows the GitHub links and an install command that works from git. Without it, both say "Coming soon". |
| `NEXT_PUBLIC_SITE_URL` | `https://hexanova.example` | Canonical link and social image address. |
| `NEXT_PUBLIC_NPM_PUBLISHED` | `true` | Shows `npm install -g hexanova`. Set it only after `npm publish`. On GitHub, add a repository variable named `NPM_PUBLISHED`. |
