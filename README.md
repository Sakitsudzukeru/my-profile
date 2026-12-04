# my-profile

Personal site (Vue 3 + Vite) with PDF resumes generated from the same content.

## Editing content

All texts and facts live in [`content/`](content/) — no code changes needed:

| File | What's inside |
| --- | --- |
| `content/profile.yaml` | language-independent facts: birth month, job dates, numbers, contacts, stack tiles, project links, gallery images, PDF page limits |
| `content/en.yaml`, `content/sr.yaml`, `content/ru.yaml` | texts in each language (English is the default and the reference structure): **status** (city / what I'm looking for), experience, education, PDF resume, site texts |

Typical updates:

- **Moved / looking for something else** → the `status:` block at the top of each language file.
- **Changed jobs** → `job` in `profile.yaml` (remove `end` while still working there), then `experience` in every language file.
- **New experience bullet** → add it to `experience.projects[].bullets` in every language file. A plain string goes to the site *and* the PDF; use `{ site: …, cv: … }` for different wording, or only one key to show it in one place.

Winter theme (snow + cats in Santa hats) turns on by itself in December–February; `winterTheme` in `profile.yaml` forces it `on`/`off`, and `?winter=on` in the URL previews it any time.

Computed placeholders (`{years}`, `{yearsText}`, `{age}`, `{ageText}`, `{n.smsOut}`, `{languages}`, `{status.…}`) are listed at the top of `ru.yaml`.

## Commands

```sh
npm run dev      # site at http://localhost:5173/my-profile/ — PDFs at /my-profile/cv/… are rebuilt from YAML on every request
npm run check    # validate content: ru/en have the same structure, placeholders exist, dates parse, PDFs fit the page limit
npm run cv       # same as check, and saves the PDFs into ./cv-preview/ to look at
npm run build    # type-check + build; fails if the content check fails; PDFs end up in dist/cv/
npm run deploy   # build and publish to GitHub Pages
```

## How it fits together

- `src/content/schema.ts` — types of the YAML files.
- `src/content/resolve.ts` — fills placeholders, computes periods/ages, splits shared items into site and PDF versions.
- `src/content/validate.ts` — the content checks.
- `src/content/build.ts` — assembles the site content from the resolved data.
- `scripts/content/` — Node side: YAML loader, PDF renderer (jsPDF), Vite plugin, CLI.
