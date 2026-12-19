# The traffic loop

SEO Machine runs as an open loop whose only goal is more visitors from search and AI answers to
the shops in this repo: gohappyclub.com and bannergoods.com first, then the other sites.
Each run measures, picks one lever, ships it, and writes down what happened, so the next run
starts where this one stopped. Runs happen in Claude sessions on Dane's subscription. Nothing in
the loop uses Claude API tokens.

## One run

1. **Read the state.** Read this file, `backlog.md`, the last rows of `metrics.md` and
   `experiments.md`.
2. **Measure.** Run `measure.js` through the Cloudflare connector (paste it into its `execute`
   tool) and add one row per site to `metrics.md`. Add Search Console or Bing numbers when a
   session can read them, and leave the column empty when it can't. Never guess a number.
3. **Check open experiments.** For every experiment in `experiments.md` whose check date has
   come, compare the metric it named with its baseline, then write the result and keep, change
   or revert it.
4. **Pick the next lever.** Take the top `ready` item in `backlog.md`. Skip anything marked
   `needs Dane`. One lever per run, so each change can be measured on its own. If an earlier
   loop pull request is still waiting to be merged, ship nothing new: measure, log and stop, so
   pull requests don't pile up.
5. **Ship it** as one pull request: build with `--strict`, run `npm test`, open the PR, and
   log it in `experiments.md` with the metric to watch, its baseline and a check date.
6. **Re-rank the backlog** with what this run learned, and add new ideas at the bottom.
7. **Report** in two or three lines: what moved, what shipped, and anything that waits on Dane.

## What a run does on its own, and what waits

| Step | Who |
|---|---|
| Read analytics, crawl logs, sitemaps, live pages | the loop |
| Write guides, fix links, structured data, page copy on guides, open a PR | the loop |
| Merge a PR | Dane, unless he says the loop may merge a kind of change |
| Change existing product, price, checkout or theme pages beyond links | Dane's yes first |
| Anything public outside the sites (social posts, forum answers, listings) | Dane's yes, shown as a draft |
| Opening an account, accepting terms, paying for anything | Dane |
| Search Console or Bing Webmaster settings | Dane, or a session he asks |

## Rules for every change

- No invented business facts: no prices, minimums or turnaround times the site doesn't already state.
- A number on a page links to its source.
- Go Happy Club and Banner Goods sell the same four products, so their guides cover different
  questions. Never copy a page from one site to the other.
- New pages pass the SEO check (`npm run build -- --strict`) with no warnings.
- Each experiment names one metric and a check date at least 14 days out, because search
  engines take weeks to react.

## Metrics, from most to least direct

1. Clicks and impressions from Google Search Console and Bing Webmaster Tools (when readable).
2. Human visits by referrer, once Cloudflare Web Analytics is on (backlog item).
3. Crawler fetches of guide pages: Googlebot, Bingbot, OAI-SearchBot, GPTBot, ClaudeBot,
   PerplexityBot. These lead traffic: a page nobody crawls can't rank.
4. Zone page views and unique visitors (mostly bots today, so a weak signal).
