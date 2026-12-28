# seo machine

One repo that builds many static marketing sites, one per domain, with
[Eleventy](https://www.11ty.dev) set up to work like Jekyll. Each site has its own
`_config.yml`, content and output folder, and none of them can see the others. A shared
theme gives every page the SEO essentials and checks them on every build. Each domain
deploys to its own Cloudflare Pages project.

```
sites/
  ledger.example/                a SaaS site; goal: free-trial signups
    _config.yml                  title, url, description, goals, organization, colors...
    _data/navigation.yml         the header menu
    _posts/2026-09-02-title.md   blog posts, dated by file name
    blog/index.md                the blog's list page (layout: list)
    index.md, pricing.md, ...    pages
    assets/                      images, copied as-is
    lighthouse.json              optional Lighthouse budget overrides
  plumbing.example/              a local business site; goal: phone calls and bookings
  gohappyclub.com/               Happy Club, custom promotional wearables; goal: email signups
  bannergoods.com/               Banner Goods, custom merch (Craft v2 design, past-work photo slots); goal: email signups
theme/                           shared _layouts, _includes, CSS, sitemap, robots, feed, 404
lib/                             the Eleventy config, SEO tag and SEO check
scripts/                         build, deploy and new-site commands
lighthouse/                      Lighthouse runner and default budgets
dist/<domain>/                   static output, one folder per site
```

## Coming from Jekyll

Most of it is what you know. These are the differences.

| Jekyll | Here |
|---|---|
| `_config.yml` | `sites/<domain>/_config.yml`, one per site. `url` must match the folder name. |
| `_layouts/`, `_includes/` | Same. The shared ones live in `theme/`, like a theme gem. A file with the same path in a site folder replaces the theme's. |
| `_posts/YYYY-MM-DD-title.md` | Same. URL comes from `permalink:` in `_config.yml` (default `/blog/:title/`; `:year`, `:month`, `:day` also work). |
| `_data/navigation.yml` → `site.data.navigation` | Same file, but use `navigation` in templates. |
| `_drafts/`, `published: false` | Same: not built. |
| `defaults:` in `_config.yml` | Same, with `scope.path` and `scope.type` (`posts` or `pages`). Markdown pages default to `layout: page`. |
| `{{ page.title }}`, `{{ page.description }}` | `{{ title }}`, `{{ description }}`. Front matter is top-level. `page.url` and `page.date` still work. |
| `{{ content }}` in layouts | Same. |
| `{% include file.html key="value" %}` and `include.key` | Same. |
| `site.posts` | `collections.posts` (newest first). |
| `site.pages` | `collections.all` |
| `{% seo %}` (jekyll-seo-tag) | Same tag, with richer JSON-LD (see below). |
| jekyll-sitemap, jekyll-feed | Built in: `sitemap.xml` and `feed.xml`. Use `sitemap: false` to leave a page out. |
| `redirect_from:` (jekyll-redirect-from) | Same front matter. It becomes a 301 in Cloudflare's `_redirects` file. |
| `last_modified_at:` | Same. It's used for "Updated" dates, `dateModified` and the sitemap. |
| Filters: `absolute_url`, `relative_url`, `date_to_xmlschema`, `date_to_string`, `date_to_long_string`, `xml_escape`, `jsonify` | Same. |
| `bundle exec jekyll build` | `npm run build` (every site) or `npm run build -- --site <domain>`. |
| `bundle exec jekyll serve` | `npm run serve -- --site <domain>` |
| kramdown | markdown-it with kramdown-style heading ids and smart quotes. |

## Use it

Needs Node 22.12 or newer.

```sh
npm install
npm run build                                   # every site -> dist/<domain>/
npm run build -- --site ledger.example --strict --verbose
npm run serve -- --site ledger.example          # preview at http://localhost:4000, rebuilds on save
npm run new-site -- mysite.com "My Site"        # scaffold a site
npm test                                        # isolation, output and unit tests
npm run wireframe -- --site gohappyclub.com     # redraw each page archetype's wireframe image
node scripts/deploy.mjs --site ledger.example --dry-run   # show what a deploy would do
```

`--strict` fails a site that has SEO errors. `--verbose` also prints warnings.

## Page archetypes and wireframes

A site can define page archetypes: one layout per kind of page, drawn as a simple grayscale wireframe.
gohappyclub.com has three, `home`, `product` and `collection`, in `sites/gohappyclub.com/_archetypes/`.
Each archetype is two files that say the same thing:

- `home.html`, an HTML skeleton of the page's blocks, and
- `home.png`, the same skeleton drawn as a grayscale wireframe.

The build turns each skeleton into the layout `_layouts/home.html` (pages use it with `layout: home`), so the
wireframe dictates the page's layout. Rows become a 12-column grid that stacks on phones.

**In the image**, each kind of block is one flat gray on a white page. Headings are black bars (a taller bar is
a higher level: h1, h2, h3), buttons are dark gray, images are mid gray, text is light gray lines, and panels are
very light gray boxes holding other blocks. Spacing groups them: the widest gaps separate sections, a medium gap
separates groups in a section, a narrow gap separates blocks in one column, and text lines sit closer still.
Columns snap to a 12-column grid. The image can be any size; spacing is judged relative to its width. The
site's header (with breadcrumbs) and footer are drawn as light gray bands across the full width at the top and
bottom; reading an image skips bands at its top and bottom that touch its left edge, so they're context, not part of the archetype.

| Block | Gray | Skeleton |
|---|---|---|
| Heading | `#000000` | `<h1>`, `<h2>`, `<h3>` |
| Button | `#404040` | `<a>` |
| Image | `#808080` | `<figure data-ratio="4:3">` |
| Text | `#b0b0b0` | `<p data-lines="3">` |
| Panel | `#e0e0e0` | `<div data-span="3" class="panel">` |
| Page | `#ffffff` | |

**In the skeleton**, a `<section>` holds blocks, or `<div class="row">` rows of `<div data-span="1-12">` columns.
`data-slot="name"` says what fills a block: the build includes `_includes/slots/name.html` there. A row whose
columns are all alike with one slot repeats for as many items as there are (one card per product), so its
column count only sets how many fit across. A block without a slot shows a "[Placeholder]" on the page.

**Converting:**

```sh
npm run wireframe -- --site gohappyclub.com                          # skeleton -> image, for every archetype
npm run wireframe -- --site gohappyclub.com --from new-home.png home # image -> skeleton
npm run wireframe -- --site gohappyclub.com --check                  # does every image read back as its skeleton?
npm run wireframe -- --site gohappyclub.com --layout home            # print the layout the build makes
npm run wireframe -- --site gohappyclub.com --plain                  # draw from the skeleton alone (no browser)
```

Drawing an image builds the site and measures one page of each archetype in Chrome (found through `CHROME_PATH`,
Playwright's download or a system install), so the wireframe has the page's real proportions: each heading as
long as its text, each text block with as many lines as it wraps to, real image shapes and button widths, and
one card per real item. The page is the first one using the archetype, or the one named in `_config.yml`:

```yaml
wireframes:
  product: /products/custom-hats/
```

A block that's empty on that page, like the FAQ before any page has questions, isn't drawn; reading the image
back keeps it in the skeleton. `--plain` draws fixed-size blocks straight from the skeleton instead.

Reading an image keeps the slot names of the skeleton it replaces, matching blocks of the same shape in order,
and lists any block it couldn't name. Text line counts come from the image. A drawing that wouldn't read back
as its skeleton isn't saved. `npm test` checks that every image reads back as its skeleton, that each archetype
converts to an image and back unchanged, and (when Chrome is available) that drawing from the built pages works.

## How sites stay isolated

- Each site is its own folder with its own `_config.yml`, and its `url` must match the folder name.
- A file or symlink in a site folder that points outside it fails the build.
- Each site builds separately: `theme/` plus that one site folder are combined in `.build/<domain>/`,
  so a site can only see the shared theme and its own files.
- Each site builds to its own `dist/<domain>/` through a staging folder that only replaces the
  previous output when the build succeeds, so a broken site keeps its last good build.
- `npm run build` carries on past failures; one site's error never stops another.
- CI runs one job per site with `fail-fast: false`, so each site passes or fails on its own.

## SEO built in

`{% seo %}` in `theme/_layouts/default.html` writes:

- The `<title>` (from `title_format`, or `seo_title` in front matter), meta description, canonical
  URL and robots tag.
- Open Graph and Twitter card tags, with a per-page `image` or the site's default.
- JSON-LD in one `@graph`: the organization (or any LocalBusiness type such as `Plumber`, with
  address, geo, hours and service area), WebSite, WebPage and BreadcrumbList. It also adds
  BlogPosting for posts, FAQPage when the page has `faq` (also shown on the page, as Google
  requires), and Service with an Offer when it has `service`.

The theme also adds visible breadcrumbs, one `<h1>` per page, a table of contents on long posts,
clean trailing-slash URLs, `sitemap.xml` (with `<lastmod>` from `last_modified_at`, the post
date or the file's last git commit), `robots.txt`, `feed.xml` when the site has posts, and a
`404.html`.

### AI crawlers and llms.txt

Every site's `robots.txt` welcomes AI crawlers by name, so ChatGPT, Claude, Perplexity, Gemini
and other assistants can find, quote and link to the site: OpenAI (`OAI-SearchBot`,
`ChatGPT-User`, `GPTBot`), Anthropic (`Claude-SearchBot`, `Claude-User`, `ClaudeBot`),
Perplexity, Google-Extended, Applebot-Extended, Meta, Amazon, DuckDuckGo, Mistral and Common
Crawl. The list lives in `lib/robots.mjs`; add new bots there and every site picks them up on its
next build. Named groups repeat the site's `Disallow:` lines, because a crawler that finds its
own name ignores the `User-agent: *` group.

Each site can change this under `robots:` in `_config.yml`:

```yaml
robots:
  disallow: [/private/]   # applies to every crawler, AI ones included
  ai_training: false      # block bots that train models, keep AI search and assistants
  ai_crawlers: false      # block every AI crawler
  block_agents: [AhrefsBot]  # block any bot by name
```

The build also writes `/llms.txt` ([llmstxt.org](https://llmstxt.org)): the site's title,
description and every indexable page and post with its description. Set `llms_txt: false` to
leave it out.

Cloudflare can block AI bots before they reach `robots.txt`. In the Cloudflare dashboard, keep
**AI Crawl Control** (or "Block AI bots") off for these sites, and don't turn on Cloudflare's
managed `robots.txt`.

Add `indexnow_key:` (8-128 letters, digits or hyphens, e.g. `openssl rand -hex 16`) to a site's
`_config.yml` and every production deploy pings [IndexNow](https://www.indexnow.org) with the
sitemap's URLs, so Bing, DuckDuckGo, Copilot and Yandex crawl changes within hours. The build
publishes the key at `/<key>.txt`; it isn't a secret. Google doesn't use IndexNow, so submit the
sitemap in Google Search Console too.

Pages ship no JavaScript, use a system font stack, and inline one small stylesheet, so nothing
blocks rendering. Images with a `/path` get their `width` and `height` filled in from the file,
plus `loading="lazy"`. A typical page is about 9 KB.

## The SEO check

After each build, every page's HTML is checked:

- **Errors** (these fail with `--strict`): a missing title, description or canonical; anything
  other than exactly one `<h1>`; images without alt text; broken internal links; duplicate titles
  or descriptions; redirects to pages that don't exist.
- **Warnings**: titles over 60 characters; descriptions outside 50 to 160 characters; skipped
  heading levels; images without dimensions; URLs that aren't lowercase-hyphenated; thin pages
  (under `lint.minWords`, 250 by default); temporary redirects; and a page's target `keyword`
  missing from its title, description, `<h1>` or first 150 words.

## The traffic loop

`loop/` holds an open loop whose only job is more visitors. Each run reads `loop/LOOP.md`, ships
one traffic play from `loop/backlog.md` (a tool, a page, a template), writes any outside steps
(listings, posts, pitches) as drafts in `loop/drafts/` for approval, and logs it in
`loop/experiments.md`. Numbers get a weekly glance in `loop/metrics.md`. Runs happen in Claude
sessions on a subscription, with no API tokens.

## The SEO engine

Each site can keep a list of the searches and AI questions it wants to win in `_seo/targets.yml`, and
`scripts/seo.mjs` turns that list into pages. The build ignores `_seo/`, so nothing there is published.

```sh
npm run seo -- coverage --site gohappyclub.com   # which targets have a page; writes _seo/report.md
npm run seo -- discover --site gohappyclub.com   # adds Google autocomplete ideas as `status: idea` targets
npm run seo -- brief    --site gohappyclub.com   # a brief per gap in _seo/briefs/: URL, keyword, links, rules
npm run seo -- draft    --site gohappyclub.com --slug dad-hat-vs-baseball-cap
                                                 # a drafting prompt in _seo/prompts/ for a Claude session
```

A target is `covered` when a page's keyword, title or heading holds the query's words (descriptions and
FAQ questions count half), when the query is a page's keyword or FAQ question word for word, or when the
target pins a `page:`. Targets marked `type: ai` are questions people ask AI assistants; answer them in a
page's first sentences and in its `faq`, which becomes FAQPage structured data and appears in `llms.txt`.

The loop: `discover` (or add targets by hand), review the ideas, `brief`, write or `draft` the page, read
it, run `npm run build -- --site <domain> --strict --verbose`, and merge. Nothing here calls the Claude
API: pages are written in a Claude session on a subscription (Claude Code, or a Claude chat with repo
access) from the brief or from the `draft` prompt, for example `claude "$(cat sites/<domain>/_seo/prompts/<slug>.md)"`.
Without `--publish` the prompt asks for `published: false`, so a page stays a draft until someone reads it.

The **SEO engine** workflow (`.github/workflows/seo.yml`) runs `discover`, `coverage` and `brief` for every
site with a targets file each Monday, or on demand from the Actions tab, and attaches the results to the run.

## Front matter

```yaml
---
title: "Water Heater Repair in Austin"   # also the og:title
description: "..."                        # 50-160 characters
keyword: "water heater repair"            # target phrase the SEO check looks for
layout: page                              # page (default), post, list, or your own
seo_title: "..."                          # replaces the templated <title>
heading: "..."                            # replaces the <h1> when it should differ from title
nav_title: "..."                          # shorter name for breadcrumbs
lede: "..."                               # intro line under the heading
author: "Maya Chen"
last_modified_at: 2026-10-01
image: /assets/hero.png                   # or { path: ..., alt: ... }
noindex: true                             # adds noindex and leaves it out of the sitemap
sitemap: false                            # just leaves it out of the sitemap
canonical_url: "https://..."              # points at another URL
redirect_from: [/old-url/]
published: false                          # not built at all
cta: false                                # hides the closing call to action
service:                                  # Service + Offer schema
  name: "Drain cleaning"
  price: 129
faq:                                      # visible FAQ + FAQPage schema
  - q: "Question?"
    a: "Answer."
---
```

`layout: list` shows every page one level below it: put `services/index.md` with
`layout: list` next to `services/drain-cleaning.md` and the list builds itself.

## Designs from Claude Design

Each site's look comes from its own design, made in [Claude Design](https://claude.ai/design). The shared
theme supplies the layouts and a plain default; a site's design replaces its colors, fonts and radius,
and only that site changes.

1. Design the site in Claude Design (a design system for the brand, or a page design).
2. Get it to Claude: use **Send to Claude Code** (handoff) and ask it to apply the design to the domain,
   or **Export** as .zip or standalone HTML and attach it in the project.
3. Claude (or you) runs the import, previews it, and opens a PR; the Lighthouse gate checks it like any change:

```sh
npm run design -- --site gohappyclub.com --from happy-club.zip --source https://claude.ai/design/...
npm run serve -- --site gohappyclub.com
```

`--from` takes a .zip export, a folder, a standalone .html page, a .css file or a design tokens .json.
The import writes `sites/<domain>/_design/`:

| File | What it is |
|---|---|
| `tokens.css` | Generated. The design's tokens and fonts, with the theme's `--brand`, `--ink`, `--bg`, `--muted`, `--soft`, `--line`, `--radius`, `--font`, `--font-heading` pointed at them. Re-import to change it. |
| `fonts/` | Generated. The design's .woff2/.woff files, served from `/assets/fonts/`. Google Fonts are downloaded so the site hosts them itself (latin subset; `--subsets latin,latin-ext` for more). |
| `site.css` | Yours, never touched by an import: styles the tokens can't express. |

Both CSS files are inlined after the theme's CSS on every page of that site, so keep them small. For
structural changes (a different header, a new hero), put files in the site's own `_layouts/` or
`_includes/`; they replace the theme's for that site only. The import warns about color pairs under 4.5:1
contrast and heavy fonts, the two things a design most often costs in Lighthouse.

## Shopify products

Any site can show products from a Shopify store and send buyers to Shopify's checkout, while the
site itself stays on Cloudflare. It's off until the site's `_config.yml` has a `shopify:` block:

```yaml
shopify:
  store: your-store.myshopify.com   # Shopify admin > Settings > Domains
  storefront_token: ""               # public token from Shopify's Headless channel (optional)
```

Then put products on any page:

```liquid
{% shopify_products "canvas-tote, dad-hat" %}
{% shopify_collection "frontpage" 8 %}
```

Products are fetched from the Storefront API at build time, so each card's photo, name, price
and options are in the page's HTML, with Product structured data for search engines and AI
assistants. The Buy now button creates a Shopify cart in the browser and opens Shopify's checkout.
Prices and stock update on the next deploy. If Shopify can't be reached during a build, the
products are left out and the build carries on with a warning. Several sites can share one store,
each showing its own products or collections.

To connect a store: create it, add the products, install the free Headless channel, create a
storefront, and copy its public access token and the store's myshopify.com address into the site's
`_config.yml`. The public token is meant to be visible in the browser; never paste the private one.

## Lighthouse

The Lighthouse checks run against `dist/<domain>/`, using the pages in each site's sitemap.
Default budgets apply, with optional per-site overrides in `sites/<domain>/lighthouse.json`.
Every page of both sample sites scores 100 for Performance, Accessibility, Best Practices and
SEO on mobile. See `lighthouse/README.md`.

## Cloudflare Pages

Every domain deploys to its own Cloudflare Pages project, named after the domain
(`ledger.example` becomes `ledger-example`). To change that, add to `_config.yml`:

```yaml
cloudflare:
  project: ledger-example
  productionBranch: main
  domains: [ledger.example]   # custom domains attached on production deploys
  kv: { MY_KV: <namespace id> } # optional KV bindings, set on the project before each deploy
```

The two example sites set `deploy: false` under `cloudflare:`, so they are built and checked but
never deployed. Remove that line for a real domain.

Each build writes the files Pages reads from the output root:

- `_headers`: security headers, caching for `/assets/`, and `X-Robots-Tag: noindex` on every
  `*.pages.dev` hostname, so preview and default URLs never compete with the real domain in search.
- `_redirects`: from `redirect_from` front matter (or `redirects:` in `_config.yml`), only when
  there are any. A source like `/old/` also gets an `/old` line, because Pages matches paths exactly.
- `404.html`, which Pages serves with a 404 status for unknown paths.

Pages already redirects `/about` to `/about/`, which matches the site's URLs.

### Deploying

`node scripts/deploy.mjs --site <domain>` creates the Pages project if it doesn't exist, uploads
`dist/<domain>/`, and on the production branch attaches each custom domain. It needs two
environment variables:

- `CLOUDFLARE_API_TOKEN`: an API token with the Account > Cloudflare Pages > Edit permission.
- `CLOUDFLARE_ACCOUNT_ID`: the account ID from the Cloudflare dashboard.

In CI, add both as repository secrets. `.github/workflows/sites.yml` runs one job per domain
that builds and SEO-checks the site, runs Lighthouse, and deploys only if both pass. Pushes to
`main` go to production; pull requests from this repo get a preview at
`<branch>.<project>.pages.dev`. Without the secrets, every step except the deploy still runs.

DNS is created automatically when the domain's zone is on the same Cloudflare account. Otherwise,
point a CNAME at `<project>.pages.dev`. Pages can't redirect `www` to the apex with `_redirects`;
use a Cloudflare Bulk Redirect or Redirect Rule for that.

### Going live with a domain registered at Namecheap (gohappyclub.com)

`sites/gohappyclub.com` deploys to the Pages project `gohappyclub-com`, and production deploys
attach both `gohappyclub.com` and `www.gohappyclub.com`. A bare domain like `gohappyclub.com`
can only point at Pages when Cloudflare runs its DNS, so the domain moves its nameservers
to Cloudflare while the registration stays at Namecheap.

1. **Add the site to Cloudflare.** In the Cloudflare dashboard choose *Add a domain*, enter
   `gohappyclub.com`, and pick the **Free** plan.
2. **Check the copied DNS records.** Cloudflare scans the existing records. Compare them with
   Namecheap's *Advanced DNS* tab and add anything missing, above all the **MX** and **TXT**
   (SPF, DKIM, DMARC, verification) records, or email will stop working. Delete any old `A` or
   `CNAME` records for `@` and `www` that point at a previous host (such as Namecheap's parking
   page); Pages adds its own in step 5.
3. **Switch nameservers at Namecheap.** In Namecheap go to *Domain List → Manage →
   Nameservers*, choose *Custom DNS*, and enter the two nameservers Cloudflare shows. If DNSSEC
   is on at Namecheap, turn it off first (you can turn it on again in Cloudflare later).
4. **Wait for Cloudflare to say the domain is Active.** This usually takes minutes, sometimes
   up to a day.
5. **Deploy.** Once the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets are set, a
   push to `main` deploys the site and attaches both domains; because the zone is on the same
   account, Cloudflare creates the DNS records and certificates. (To do it by hand instead:
   *Workers & Pages → gohappyclub-com → Custom domains → Set up a domain*, once for each name.)
6. **Redirect www to the bare domain.** In the `gohappyclub.com` zone, open *Rules → Redirect
   Rules → Create rule* (or use the *Redirect from WWW to root* template):
   - When: *Hostname* equals `www.gohappyclub.com`
   - Then: *Dynamic* redirect to `concat("https://gohappyclub.com", http.request.uri.path)`,
     status **301**, with *Preserve query string* on.

   Check it with `curl -sI https://www.gohappyclub.com/products/`, which should return a 301
   to `https://gohappyclub.com/products/`.

### Going live with llmrun.com (DNS at Namecheap, MCP server on exe.dev)

`sites/llmrun.com` deploys to the Pages project `llmrun-com`, but `cloudflare.deploy` is
`false` until the page is approved. A bare domain can only point at Pages when Cloudflare runs
its DNS, so llmrun.com's nameservers have to move to Cloudflare (the registration stays at
Namecheap). `mcp.llmrun.com` is a CNAME to the exe.dev VM (`llmrun.exe.xyz`) and keeps working
as long as that record is copied over before the switch and left unproxied.

1. **Add the site to Cloudflare.** *Add a domain*, enter `llmrun.com`, pick **Free**.
2. **Check the copied records against Namecheap's *Advanced DNS* tab.** In particular:
   - `mcp` CNAME `llmrun.exe.xyz`, set to **DNS only** (grey cloud), as the llmrun-mcp
     README's deploy steps say. Cloudflare may default a copied record to proxied.
   - Any **MX** and **TXT** records (email, SPF, verifications).
   - Delete the `@` and `www` records that point at llmrun.com's current host; Pages adds its
     own in step 6. Whatever llmrun.com shows today stops showing then.
3. **Turn off DNSSEC at Namecheap** if it's on.
4. **Switch nameservers at Namecheap:** *Domain List → Manage → Nameservers → Custom DNS*,
   then the two Cloudflare nameservers. Resolvers see either the old or new nameservers for a
   while; both answer the same `mcp` CNAME, so the MCP server doesn't go down.
5. **Wait for Cloudflare to show the domain as Active**, then check the MCP server:
   `curl https://mcp.llmrun.com/healthz` should print `ok`.
6. **Deploy the page.** Set `cloudflare.deploy: true` in `sites/llmrun.com/_config.yml`
   and merge to `main`. The deploy attaches `llmrun.com` to `llmrun-com` and Cloudflare creates
   the record and certificate.

Signups go to a Formspree form: `contact.form_action` in `sites/gohappyclub.com/_config.yml` is
its endpoint. The form is plain HTML (no JavaScript), with Formspree's `_gotcha` spam trap and a
`_subject` line; set the form's redirect in Formspree to `https://gohappyclub.com/thanks/`. The form posts `email` and an
optional `interest` (hats, tote bags, blankets, socks or something else). Until it's set, the
signup page shows a yellow "[Placeholder]" note. Once it's set, the signup page and each product
page show the form (`signup_form: true`, set for `products/` in `_config.yml` defaults); other
pages link to the signup page.

### Product Image Studio (gohappyclub.com/studio/)

A chat page, open to anyone, for making product images as SVGs with [QuiverAI](https://quiver.ai/).
Describe a product ("a navy dad hat with a smiling sun on the front"), pick one of the options
QuiverAI draws, then keep chatting to change it ("make the brim white"). Each image can be
downloaded as an `.svg` or copied as code.

- New images use QuiverAI's text-to-SVG endpoint (`/v1/svgs/generations`) with a style guide you
  can edit under *Options*; follow-up messages use its SVG edit endpoint (`/v1/svgs/edits`) on the
  highlighted image. An optional reference image can be attached to either.
- The page is `sites/gohappyclub.com/studio.html`. The QuiverAI calls go through
  `sites/gohappyclub.com/_worker.js`, a Pages worker, so the API key never reaches the browser.
  `_routes.json` runs that worker only for `/studio/` and `/api/studio/*`; every other page is
  served as a plain static file, exactly as before.
- Anyone with the link can use it, and every image spends QuiverAI credits. The API only answers
  requests from the studio page itself, so other websites can't borrow the key.
- Every image gets its own link: `/studio/i/<id>/` is a page with the image, its prompt, a
  download button and "Open in the studio to change it"; `/studio/i/<id>.svg` is the file itself.
  Images are kept in the Cloudflare KV namespace `gohappyclub-studio`, which
  `cloudflare.kv` in `_config.yml` binds to the Pages project as `STUDIO_IMAGES` on every deploy.
  `studio-image.html` is the page template. The SVG files are served with a strict
  Content-Security-Policy, so they can't run scripts on the site.
- Every chat gets its own URL, `/studio/c/<id>/`: the page moves there when a new chat's first
  image arrives, and opening that URL later (or reloading) shows the whole chat. Chats are saved in
  the same KV namespace. `/studio/list/` lists every chat, newest first (template:
  `studio-list.html`), and each image page links back to its chat.
- Real drawings can take minutes, so the worker asks QuiverAI to stream and passes progress to the
  page as it arrives (one JSON object per line: `progress`, `draft`, then `done` or `error`). The
  page shows the drawing phase, rough previews, and any error as a message in the chat. It gives up
  after 6 minutes.
- With a `sk_test_` key QuiverAI returns "SANDBOX RESULT" placeholders; the chat says so.
- It stays out of search: `noindex`, left out of the sitemap (so Lighthouse doesn't audit it),
  and not linked from the site.

**Setup (once):** in Cloudflare open *Workers & Pages → gohappyclub-com → Settings → Variables
and Secrets* and add this **secret** for Production (and Preview, if you want the studio on
preview URLs too):

- `QUIVERAI_API_KEY`: an API key from QuiverAI. A `sk_test_...` sandbox key returns fixed
  sample images for free, which is handy for a first check.

Secrets apply from the next deploy, so push to `main` (or re-run the latest `sites` workflow) after
adding it. Tests for the worker, with QuiverAI faked, are in `tests/studio.test.mjs`.
