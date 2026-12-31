# SEO Machine daily routine (Claude Code)

A Claude Code routine Dane creates himself, like City Social's "CitySocial Feature Loop", so the
daily run doesn't depend on a chat wake. It runs on Dane's subscription.

## Settings

- **Name:** SEO Machine Traffic Loop
- **Repository:** danecjensen/seo-machine
- **Schedule:** daily, 8:13 AM Central (14:13 UTC)
- **Connectors:** none needed. Add Cloudflare only if the Monday numbers glance should run too.
- **Environment:** the default cloud environment, with network access to github.com and the npm registry.

## Prompt

```
You are the daily SEO Machine traffic loop for danecjensen/seo-machine. Its only goal is more
visitors to gohappyclub.com and bannergoods.com.

1. Read loop/LOOP.md and follow it exactly. It says how a run works, what you may do on your own
   and what waits for Dane.
2. Read SUMMARY.md and REQUEST-INDEXING.md from the search-console-data branch:
   gh api "repos/danecjensen/seo-machine/contents/SUMMARY.md?ref=search-console-data" --jq .content | base64 -d
   If Google hasn't indexed pages, today's play works on those first, as LOOP.md step 2 says.
3. Ship one play on a branch named claude/loop-<date>-<play>. Run npm run build -- --strict and
   npm test. Open one pull request with a Before/After description.
4. Merge it only when every check on its latest commit has passed, as Dane allowed on Dec 20 for
   the loop's own site changes. If the merge is refused for any reason, leave the pull request
   open, say so at the end of your run, and don't try another way to merge or push to main.
5. Log the run in loop/experiments.md and put any outreach in loop/drafts/. Don't post, send,
   sign up or contact anyone, and don't sign in to any site, Google included.
6. End with three lines: what shipped, the pull request, and what waits on Dane (including the
   top pages from REQUEST-INDEXING.md for a manual "Request indexing").
```

## What it can and can't do on its own

| Can | Can't |
|---|---|
| Read the repo, the backlog and the Search Console results branch | Sign in to Google or click "Request indexing" (no API exists for it) |
| Build pages, tools and fixes, run the strict build and tests | Post, send, pitch or list anything outside the repo |
| Open a pull request and merge it once every check passes, if its GitHub permissions allow the merge | Work around a refused merge: it leaves the pull request for Dane |
| Write outreach drafts into loop/drafts/ | Change prices, products, checkout or theme pages beyond adding links |
| Report in its own run log in Claude Code | Message Dane in Claude Duet; the chat sees its work through the repo |

The Search Console job (`.github/workflows/search-console.yml`) runs every 4 hours by itself in
GitHub Actions once its key exists, whether or not the routine runs.
