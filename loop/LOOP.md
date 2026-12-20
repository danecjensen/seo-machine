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
   free templates to download. Build it, run `npm run build -- --strict` and `npm test`, and
   open one pull request.
3. **Prepare the outside half.** Most plays need someone to hear about them: a directory
   listing, a forum answer, a Pinterest pin, a pitch to a writer. Write those as a ready-to-send
   batch in `drafts/<date>-<play>.md`, so Dane can approve the whole batch in one tap. Never
   post, send, sign up or contact anyone yourself.
4. **Log it** in `experiments.md`: the play, the pull request, and what should show it worked.
5. **Add new ideas** to the bottom of `backlog.md` and re-rank it.
6. **Glance at the numbers once a week**, on Mondays: run `measure.js` through the Cloudflare
   connector and add a row to `metrics.md`. Skip it on other days.
7. **Report** in two or three lines: what shipped, and what waits on Dane.

If an earlier loop pull request is still waiting to be merged, the run still builds its play,
but on top of that branch, so Dane only ever has one pull request to merge.

## What a run does on its own, and what waits

| Step | Who |
|---|---|
| Build pages, tools, widgets and templates on the sites, open a pull request | the loop |
| Write draft posts, listings, pitches and forum answers into `drafts/` | the loop |
| Merge a pull request | Dane, unless he says the loop may merge a kind of change |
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
