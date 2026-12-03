# Site Notes

Working notes for this personal site (PRISM template). Tracks what's done,
what's still placeholder, and how to add new content.

Last updated: December 2, 2026

---

## ⚠️ Still placeholder

| Page | File | Issue |
|---|---|---|
| Profile | `content/config.toml` → `orcid` | Links to `orcid.org` homepage, not a real iD |
| (hidden) | `content/awards.toml` | Four "Example Award" cards. The nav entry is **commented out** in `config.toml`, so the page is not built or reachable. Fill the file and uncomment the nav block to bring it back. |

## 📌 Open questions / to confirm

- **LFPformer acceptance month** — news item says "Sep 2026" (a guess).
  LFP2Gene was confirmed accepted Sep 30, 2026.
- **Bio** — the third paragraph still describes the neuro-genomics work as
  in-progress ("I am working to connect..."), but LFP2Gene is now published
  (first author). Consider rewording.
- **Haaland meme photo** — still in the `avatars` carousel, though the bio now
  says FC Barcelona. Swap or drop if the mismatch bugs you.
- **Prof. Chinmay Hegde** — was a co-advisor in the original bio; currently not
  mentioned. Add back if still accurate.
- **Example blog posts** — `content/blog/` still has 3 demo posts
  (welcome, gradient descent, Monte Carlo notebook). Remove once real posts exist.
- **Degree name mismatch** — `cv.md` says "M.S. in Computer Engineering" (from the
  CV PDF); `bio.md` says "M.S. in Electrical and Computer Engineering". Pick one.
- **Cosyne author list** — the CV PDF marks Tianxiao He* and Malhar Patel* as equal
  contribution and omits Eden Wu; `publications.bib` has no stars and includes
  Eden Wu (taken from the poster itself). Confirm which is right.
- **Downloadable CV** — no PDF is linked from `/cv`. If one is wanted, it needs a
  redacted version (see "Private files" below).

---

## ✅ Current state

**About** — photo carousel (4 images), Research Assistant status, bio with linked
advisors, personal note.

**Publications** (`content/publications.bib`):
- LFPformer — NeurIPS 2026 main conference (2nd author, equal contribution)
- LFP2Gene — NeurIPS 2026 Foundation Models for the Brain and Body workshop (first author)
- Decoding Anatomical Structure — Cosyne 2026 poster (earlier version of the work)

**Teaching** — TA for Neuroinformatics (CS-GY 9223 / CS-UY 3943), Spring 2026.

**CV** — real content as of Dec 2026: M.S., three research positions
(Neuroinformatics, Flinker, VMIL/REACTIV), teaching, Caloudi internship, VIP
service, publications, skills. **Undergrad is deliberately omitted** at
Lawrence's request — don't add it back.

**Blog** — file-based, supports Markdown *and* Jupyter notebooks, with LaTeX math
(KaTeX), code highlighting, tags, and reading time.

**Research interests** (`content/about.toml`) — five chips. Deliberately worded so
each is backed by published work; "Neuro-genomics & Molecular Decoding" replaced
"...for Medicine & Drug Discovery" because the papers don't demonstrate the
therapeutic half. That ambition lives in the bio prose instead.

**Navigation** — About, Publications, Teaching, Blog, CV. Services was replaced by
Blog; Awards is commented out.

---

## How to add content

### Blog post (Markdown)
Create `content/blog/YYYY-MM-DD-slug.md`:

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

The filename becomes the URL slug. `draft: true` hides it.

### Blog post (Jupyter notebook)
1. Write the notebook and **run all cells** (outputs are read from the file;
   nothing is executed at build time).
2. Make the **first cell a Raw cell** containing the same `---` YAML frontmatter.
3. Drop the `.ipynb` into `content/blog/`.

Renders markdown cells, code, stdout/stderr, matplotlib plots, pandas tables,
and error tracebacks.

### Publication
Add an entry to `content/publications.bib`. Supported custom fields:

- `selected = {true}` — also show on the homepage
- `preview = {thumb.png}` — thumbnail, loaded from `public/papers/`
- `pdf = {/papers/file.pdf}` — renders a **PDF** button
- `poster = {/papers/file.pdf}` — renders a **Poster** button
- `url = {...}` — renders an **OpenReview** button
- `code = {...}` — renders a **Code** button
- `*` after an author name — equal contribution (shows a superscript `*`)

Your name is highlighted automatically by matching `author.name` in `config.toml`.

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
Drop the image in `public/`, then add its path to `avatars` in `content/config.toml`:

```toml
avatars = ["/Lawrence.jpeg", "/Lawrence_tennis.jpeg"]
```

Auto-crossfades every 4s; click the left/right of the photo to switch.
Keep images small (resize large ones — a 256px avatar doesn't need 6 MB).

### News
Edit `content/news.toml`. Supports markdown (`**bold**`, links):

```toml
[[news]]
date = "Dec 2026"
content = "**Thing** happened 🎉"
```

---

## Deploy

Push to `main` → Cloudflare Pages runs `npm run build` and serves `out/`.
`out/` is gitignored; Cloudflare builds it. **Run `npm run build` locally before
pushing** — if the build fails, the deploy fails silently and the live site stays
on the old version.

Don't run `npm run build` while `npm run dev` is running — they share `.next`
and will corrupt each other.

Cloudflare Pages limit: **25 MiB per file** (LFPformer PDF is ~21 MiB).

## Private files

`work/` is gitignored — it holds unpublished/in-review material. Keep anything
not yet public there, not in `public/`.

`public/CV/` is also gitignored. The source CV PDF there contains a **mobile phone
number** and the **undergrad degree**, neither of which belongs on the site.
Anything under `public/` is served publicly, so don't commit that folder. To offer
a downloadable CV, export a redacted PDF to `public/papers/` instead.
