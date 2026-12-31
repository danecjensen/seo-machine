# The traffic loop

SEO Machine runs as an open loop whose only goal is more visitors to the shops in this repo:
gohappyclub.com and bannergoods.com first, then the other sites. Each run ships one real move
that can bring people to a site. Measuring is a quick glance, not the work. Runs happen in Claude
sessions on Dane's subscription. Nothing in the loop uses Claude API tokens.

## One run

1. **Read the state.** Read this file and `backlog.md`, and look at what shipped last in
   `experiments.md`.
2. **Ship one play.** Take the top `ready` play in `backlog.md` and build it. Think wider than
   another guide: tools and calculators people link to, embeddable widgets, statistic roundups
   bloggers cite, pages timed ahead of a season, "custom X for Y" pages for real audiences,
   free templates to download. Build it, run `npm run build -- --strict` and `npm test`, open
   one pull request, and merge it once every check passes. Dane said yes on Dec 20 to the loop
   merging its own site changes. Then check the page live.
3. **Prepare the outside half.** Most plays need someone to hear about them: a directory
   listing, a forum answer, a Pinterest pin, a pitch to a writer. Write those as a ready-to-send
   batch in `drafts/<date>-<play>.md`, so Dane can approve the whole batch in one tap. Never
   post, send, sign up or contact anyone yourself.
4. **Log it** in `experiments.md`: the play, the pull request, and what should show it worked.
5. **Add new ideas** to the bottom of `backlog.md` and re-rank it.
6. **Glance at the numbers once a week**, on Mondays: run `measure.js` through the Cloudflare
   connector and add a row to `metrics.md`. Skip it on other days.
7. **Work Search Console.** Both sites are Domain properties in Dane's Google account.
   - **Each run that ships a page:** ask Google to crawl it with URL inspection, then Request
     indexing (about 10 a day per site). This works only in Dane's own Chrome: the cloud browser
     gets turned away by Google's bot check. A run that can't reach his Chrome lists the new URLs
     in its report so they can be requested next time.
   - **Mondays:** read Pages (indexed vs not, and why), Sitemaps (last read date) and Performance
     (queries, impressions, position) for both sites. Turn what they show into the next fixes:
     a page Google shows but nobody clicks gets a better title, description and answer; a query
     a page almost ranks for gets its own section; pages stuck at "Discovered, not indexed" get
     more links from pages Google already has. Log the numbers in `metrics.md`.
   - A run that nobody started by hand doesn't sign in to Google. It skips this step and says so.
8. **Report** in two or three lines: what shipped, and what waits on Dane.

If a check fails, fix it in the same pull request. Never merge with a failing check.

## What a run does on its own, and what waits

| Step | Who |
|---|---|
| Build pages, tools, widgets and templates on the sites, open a pull request | the loop |
| Merge a site-change pull request once every check passes | the loop (Dane's yes, Dec 20) |
| Write draft posts, listings, pitches and forum answers into `drafts/` | the loop |
| Change product, price, checkout or theme pages beyond adding links | Dane's yes first |
| Post anything public, contact anyone, list a site anywhere | Dane approves the draft batch |
| Open an account, accept terms, pay for anything, run a giveaway | Dane |

## Rules for every change

- No invented business facts: no prices, minimums or turnaround times the site doesn't already state.
- A number on a page links to its source.
- Go Happy Club and Banner Goods sell the same four products, so their pages answer different
  questions. Never copy a page from one site to the other.
- Every page is useful on its own. A page made from a template still needs content specific to
  its audience, or it doesn't ship.
- Tools run in the browser and send nothing anywhere.
