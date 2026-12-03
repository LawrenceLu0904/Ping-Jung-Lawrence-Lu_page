# Site Notes

Working notes for this personal site, built from the PRISM template.
What's done, what's left, and how to add things.

Last updated: December 2, 2026

---

## Open items

**Content**
- **ORCID** (`content/config.toml`) still points at `orcid.org`'s homepage, not a
  real iD. Fill it in or delete the line to hide the icon.
- **Awards** (`content/awards.toml`) still holds four "Example Award" cards. The
  nav entry is commented out in `config.toml`, so the page isn't built or
  reachable. Fill the file and uncomment that block to bring it back.
- **Demo blog posts** — `content/blog/` has 3 examples (welcome, gradient descent,
  Monte Carlo notebook). Delete them once there's a real post.
- **Bio paragraph 3** describes the neuro-genomics work as in progress ("I am
  working to connect..."), but LFP2Gene is published now, first author. Could be
  reworded to match.
- **Prof. Chinmay Hegde** was a co-advisor in the original bio and isn't mentioned
  anymore. Add back if still accurate.
- **Haaland photo** is still in the `avatars` carousel, though the bio now says
  FC Barcelona.

**Facts to confirm**
- **LFPformer acceptance month** — the news item says "Sep 2026", which is a
  guess. (LFP2Gene was confirmed: Sep 30, 2026.)
- **Degree name** — `cv.md` says "M.S. in Computer Engineering" (from the CV PDF),
  `bio.md` says "M.S. in Electrical and Computer Engineering". Pick one.
- **Cosyne author list** — the CV PDF marks Tianxiao He\* and Malhar Patel\* as
  equal contribution and omits Eden Wu. `publications.bib` has no stars and
  includes Eden Wu, taken from the poster itself. One of them is stale.

**Maybe**
- **Downloadable CV** — nothing is linked from `/cv`. Would need a redacted PDF
  first; see [Private files](#private-files).
- **Cloudflare Web Analytics** (Pages project → Analytics) — free, cookieless, no
  code, and it reports page views, top pages, countries and referrers for *every*
  visitor. Better than the like counter for "who's finding my site".

---

## Current state

**About** — photo carousel (4 images), Research Assistant status, bio with linked
and bolded advisors, personal note.

**Research interests** (`content/about.toml`) — five chips, worded so each is
backed by published work. "Neuro-genomics & Molecular Decoding" replaced
"...for Medicine & Drug Discovery" because the papers don't demonstrate the
therapeutic half; that ambition lives in the bio prose instead.

**Publications** (`content/publications.bib`)
- LFPformer — NeurIPS 2026 main conference (2nd author, equal contribution)
- LFP2Gene — NeurIPS 2026 Foundation Models for the Brain and Body workshop
  (first author)
- Decoding Anatomical Structure — Cosyne 2026 poster (earlier version of the work)

**CV** — real content as of Dec 2026: M.S., three research positions
(Neuroinformatics, Flinker, VMIL/REACTIV), teaching, Caloudi internship, VIP
service, publications, skills. **The undergrad degree is deliberately omitted at
Lawrence's request. Don't add it back.**

**Teaching** — TA for Neuroinformatics (CS-GY 9223 / CS-UY 3943), Spring 2026.

**Blog** — file-based, takes Markdown *and* Jupyter notebooks, with LaTeX math
(KaTeX), code highlighting, tags, and reading time.

**Navigation** — About, Publications, Teaching, Blog, CV. Services became Blog;
Awards is commented out.

---

## How to add content

### Blog post (Markdown)
Create `content/blog/YYYY-MM-DD-slug.md`. The filename becomes the URL slug, and
`draft: true` hides a post.

```markdown
---
title: "Post Title"
date: "2026-12-15"
summary: "One-line teaser for the index card."
tags: ["math", "python"]
draft: false
---

Body. Inline math $a^2+b^2=c^2$ and display math both work.
```

### Blog post (Jupyter notebook)
1. Write the notebook and **run all cells**. Outputs are read from the file;
   nothing is executed at build time.
2. Make the **first cell a Raw cell** holding the same `---` YAML frontmatter.
3. Drop the `.ipynb` into `content/blog/`.

Renders markdown cells, code, stdout/stderr, matplotlib plots, pandas tables, and
error tracebacks.

### Publication
Add an entry to `content/publications.bib`. Your name is highlighted
automatically by matching `author.name` in `config.toml`. Custom fields:

| Field | Effect |
|---|---|
| `selected = {true}` | also show on the homepage |
| `preview = {thumb.png}` | thumbnail, loaded from `public/papers/` |
| `pdf = {/papers/f.pdf}` | renders a **PDF** button |
| `poster = {/papers/f.pdf}` | renders a **Poster** button |
| `url = {...}` | renders an **OpenReview** button |
| `code = {...}` | renders a **Code** button |
| `*` after an author name | equal contribution, shows a superscript `*` |

To make a thumbnail from a paper PDF (4:3 crop of the first page):

```python
import pymupdf
d = pymupdf.open("public/papers/paper.pdf"); p = d[0]
w = p.rect.width
pix = p.get_pixmap(matrix=pymupdf.Matrix(2.2, 2.2),
                   clip=pymupdf.Rect(0, 0, w, w * 3 / 4))
pix.save("public/papers/paper.png")
```

### Profile photo
Drop the image in `public/`, then add its path to `avatars` in
`content/config.toml`. Auto-crossfades every 4s; clicking the left or right of
the photo switches it.

```toml
avatars = ["/Lawrence.jpeg", "/Lawrence_tennis.jpeg"]
```

Resize big images first. A 256px avatar doesn't need 6 MB.

### News
Edit `content/news.toml`. Markdown works (`**bold**`, links).

```toml
[[news]]
date = "Dec 2026"
content = "**Thing** happened 🎉"
```

---

## Deploy

Push to `main`; Cloudflare Pages runs `npm run build` and serves `out/`. `out/` is
gitignored and built by Cloudflare, never committed.

Before pushing:

```sh
npm run build      # a failed build means a silently failed deploy,
                   # and the live site stays on the old version
npm run typecheck  # only if functions/ changed, see below
```

Gotchas:
- **Never run `npm run build` while `npm run dev` is running.** They share
  `.next` and corrupt each other. Kill dev, `rm -rf .next`, then build.
- **Cloudflare Pages caps files at 25 MiB.** The LFPformer PDF is ~21 MiB.
- `next build` does **not** type-check `functions/`: it's excluded from the root
  tsconfig (because `@cloudflare/workers-types` isn't under `node_modules/@types`),
  and Cloudflare bundles Functions with esbuild, which strips types without
  checking them. A type error there would ship silently, so run `npm run
  typecheck`, which covers both tsconfigs.

### Cloudflare project
- Pages project **`ping-jung-lawrence-lu-page`**, Git-integrated.
- Domains: `pingjunglawrencelu.com`, `ping-jung-lawrence-lu-page.pages.dev`.
- KV namespace **`LIKES`** (`npx wrangler kv namespace list` prints its id).
- Secret `LIKES_STATS_TOKEN` is set in the dashboard, not in the repo.

---

## Like counter

`functions/api/like.ts` is a Cloudflare Pages Function backing the like button.
It keeps one JSON blob in KV: a running total, a count per ISO country code, and
the last 100 click timestamps.

It stores **no IP addresses and no identifiers**, so there's no personal data to
protect and no privacy notice needed. The ceiling is therefore "4 likes, from
Taiwan, Germany and the US" — it can never tell you *who*. That would need a
login or fingerprinting, and neither is worth it here.

### Reading the stats

```sh
curl -s https://pingjunglawrencelu.com/api/like
# {"total":4}  public, this is what the button calls

curl -s -H "X-Stats-Token: <token>" https://pingjunglawrencelu.com/api/like
# {"total":4,"countries":{"TW":2,"DE":1,"US":1},"recent":["2026-12-..."]}
```

The token goes in a header rather than the query string so it stays out of
Cloudflare's request logs and browser history, and it's compared in constant
time. A wrong token returns 404, and so does any token when none is configured,
so the breakdown is never open by default.

To reset the counter: `npx wrangler kv key delete stats --namespace-id <id>
--remote`. Allow ~60s for the change to propagate.

### Why it works the way it does
- **The count only goes up.** There's no server-side `unlike`: with no record of
  who liked, anyone could loop `unlike` and zero the single KV blob, which has no
  backup. Un-liking is client-side, so the button toggles but the total holds.
  Inflation is recoverable noise; deletion isn't.
- **One count per browser**, via a `prism-site-like-counted` localStorage flag
  that's set once and never cleared, so toggling off and on can't double-count.
- **`readStats` builds each result from a factory**, never a spread of a
  module-level constant. A spread copies the nested `countries`/`recent`
  *references*, and the handlers mutate them, so one request's counts leaked into
  the next request in the same isolate.

### Limits
- KV has no atomic increment, so this is read-modify-write and simultaneous
  clicks can lose a count. Exact counting would need D1 or a Durable Object.
- Nothing stops someone scripting POSTs to inflate the total. Fine for a personal
  site; a real fix needs rate limiting or a signed token.
- Dedup is per browser, so a new browser or a cleared profile can like again.
- Pages Functions don't run under `npm run dev` — the fetch fails and the button
  just hides the count. Use `npx wrangler pages dev out` to exercise the API.
- A 503 (`KV namespace "LIKES" is not bound`) means the binding is missing, or a
  deploy predates it. Bindings attach only at deploy time, so redeploy after
  adding one. Wrangler has no CLI command for Pages bindings; that step is
  dashboard-only, under Settings → Bindings.

---

## Private files

Anything under `public/` is served publicly. Keep unpublished material out of it.

- **`work/`** is gitignored, for unpublished or in-review material.
- **`public/CV/`** is gitignored. The source CV PDF there holds a **mobile phone
  number** and the **undergrad degree**, neither of which belongs on the site. To
  offer a downloadable CV, export a redacted PDF to `public/papers/` instead.
- **`.wrangler/`** is gitignored: local emulator state.
