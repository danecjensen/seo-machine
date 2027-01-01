# Metrics log

One row per site per run, newest at the bottom. Crawler columns read `all requests / guide pages`
over the 7 days before the run date. Empty means the run couldn't read it; never fill a guess.
Page views and uniques are Cloudflare zone totals and are mostly bots and scanners.

| Run date | Site | Page views | Uniques | Googlebot | Bingbot | OAI-SearchBot | GPTBot | ClaudeBot | PerplexityBot | Search clicks | Search impressions | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-19 | gohappyclub.com | 1461 | 1224 | 78 / 0 | 32 / 16 | 29 / 0 | 42 / 20 | 25 / 20 | 0 / 0 | | | Baseline. 19 guides live. Googlebot fetched only robots.txt, the home page and old spam URLs from the domain's past. Search Console added today. |
| 2026-12-19 | bannergoods.com | 1076 | 1194 | 88 / 0 | 51 / 6 | 59 / 0 | 45 / 0 | 12 / 0 | 0 / 0 | | | Baseline. 7 guides went live today. Search Console added today. |
| 2026-12-28 | gohappyclub.com | 2187 | 1474 | 34 / 0 | 85 / 3 | 21 / 0 | 16 / 2 | 0 / 0 | 0 / 0 | | | 7 days to Dec 28. Googlebot still hasn't fetched a guide; Bingbot and GPTBot have started. |
| 2026-12-28 | bannergoods.com | 1892 | 1436 | 171 / 7 | 50 / 2 | 63 / 0 | 32 / 2 | 20 / 9 | 4 / 1 | | | 7 days to Dec 28. First Googlebot guide fetches (7), and ClaudeBot and PerplexityBot reached guides. |


## Search Console, Dec 31 2026

| Site | Indexed | Not indexed (main reason) | Sitemap last read | Impressions (3 months) | Avg position | Top queries |
|---|---|---|---|---|---|---|
| gohappyclub.com | 1 (home) | 29 (27 "Discovered, not indexed": Google knows them but hasn't crawled them) | Dec 29, 35 URLs | 15 | 50.7 | brand only ("happy club") |
| bannergoods.com | 21 | 5 (4 redirects, normal; www duplicates now 0) | not checked | 129 since Dec 19 | 17 | merch ideas for small business (11), how many beanies should i own (8), merchandise ideas for small businesses (6), merch concepts that sell (6), local business merch ideas (5) |

Dec 31: indexing requested for 10 Go Happy Club pages (guides hub, statistics, booth planner, swag calculator, trade show giveaways, golf, realtor, Valentine's, products people keep, worth it). Live test passed: Googlebot can fetch and index the pages.

## Search Console, Jan 1 2027 (first run of the scheduled job, 19:28 UTC)

| Site | Indexed | Not indexed | Searches (28 days) |
|---|---|---|---|
| gohappyclub.com | 11 of 36 (up from 1 on Dec 31: the 10 pages requested Dec 31 are all in) | 18 Discovered, 7 unknown | 15 impressions, brand only |
| bannergoods.com | 20 of 21 | 1 Discovered (/products/) | 68 impressions, 0 clicks; small business guide at positions 8 to 20 |

