# Experiments

Each shipped lever, the metric it should move, its baseline and when to check it. A run fills in
the result on or after the check date, then keeps, changes or reverts the change.

| # | Shipped | Site | Change | PR | Metric to watch | Baseline | Check on | Result |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-16 | gohappyclub.com | First 5 guides, then 8, then 6 (19 in all) | #25, #26, #27 | Googlebot guide fetches; search impressions | 0 guide fetches | 2027-01-02 | |
| 2 | 2026-12-19 | gohappyclub.com | Product, home, products and How it works pages link to their guides | #28 | Googlebot guide fetches | 0 | 2027-01-02 | |
| 3 | 2026-12-19 | gohappyclub.com, bannergoods.com | Both sites added to Search Console, sitemaps submitted (done by a separate task) | none | Googlebot guide fetches; indexed pages | 0 | 2027-01-02 | |
| 4 | 2026-12-19 | bannergoods.com | 7 guides and a Guides section | #29 | Googlebot and Bingbot guide fetches | 0 / 6 | 2027-01-02 | |
| 5 | 2026-12-19 | bannergoods.com | Product, home, products and How it works pages link to their guides | #30 | Googlebot guide fetches | 0 | 2027-01-02 | |
| 6 | 2026-12-20 | gohappyclub.com | Swag quantity calculator and a Tools section | #30 | Visits to /tools/; links to the tool; Bing and Google fetches of it | 0 | 2027-01-03 | |
| 7 | 2026-12-20 | gohappyclub.com | Logo mockup generator | #30 | Visits to the tool; links to it | 0 | 2027-01-03 | |
| 8 | 2026-12-20 | gohappyclub.com | Trade show booth checklist and planner, now the lead tool (Dane's pick) | #31 | Visits to the tool; links to it | 0 | 2027-01-03 | |
| 9 | 2026-12-21 | gohappyclub.com | Booth planner grows into a logistics helper: deadline timeline, 7 venue cards from official pages, who runs what, shipping, labor, who can help (Dane's ask) | #32 | Visits to the planner; links to it | 0 | 2027-01-04 | |
| 10 | 2026-12-21 | bannergoods.com | Merch table planner (how much to bring to a run of shows, packing checklist) and a Tools section | #34 | Visits to /tools/; links to the tool | 0 | 2027-01-04 | |
| 11 | 2026-12-22 | gohappyclub.com | Seasonal page, published about 7 weeks ahead: Valentine's Day gifts for employees | #35 | Googlebot fetch of the page; search impressions for it by Feb 14 | 0 | 2027-01-12 | |
| 12 | 2026-12-23 | bannergoods.com | Merch color checker (logo color ranked against 12 product colors by contrast) | #36 | Visits to the tool; links to it | 0 | 2027-01-06 | |
| 13 | 2026-12-24 | gohappyclub.com | Embed code for the swag quantity calculator (iframe page at /embed/, link back), /embed/* allowed in frames | #37 | Sites linking to the calculator; requests to /embed/ from other sites | 0 | 2027-01-07 | |
| 14 | 2026-12-25 | bannergoods.com | Audience page: brewery merch ideas, linked to the merch table planner and color checker | #38 | Googlebot fetch of the page; search impressions | 0 | 2027-01-08 | |
| 15 | 2026-12-26 | gohappyclub.com | Promotional products statistics page: every figure linked to its PPAI or ASI study, hats/totes/blankets compared, linked from the worth-it guide | #43 | Sites linking to the page; search impressions for "promotional products statistics" | 0 | 2027-01-09 | |
| 16 | 2026-12-27 | bannergoods.com | Audience page: run club merch ideas, linked from the brewery page and to the color checker and table planner | #44 | Googlebot fetch of the page; search impressions | 0 | 2027-01-10 | |
| 17 | 2026-12-28 | gohappyclub.com | Audience page: realtor closing gift ideas, linked from client holiday gifts | #45 | Googlebot fetch of the page; search impressions | 0 | 2027-01-11 | |
| 18 | 2026-12-29 | bannergoods.com | Embed code for the merch table planner (iframe page at /embed/, link back), embed section and FAQ on the tool page | #46 | Sites linking to the planner; requests to /embed/ from other sites | 0 | 2027-01-12 | |
| 19 | 2026-12-30 | gohappyclub.com | Audience page: golf outing gift ideas (players, sponsors, volunteers), linked from dad hat vs baseball cap; about 12 weeks before spring outings | #47 | Googlebot fetch of the page; search impressions | 0 | 2027-01-13 | |
| 20 | 2026-12-31 | both | Search Console fixes: Banner Goods small business guide retitled and expanded for the queries it already shows for (merch that sells, local business by type); Go Happy Club home links 5 more guides; 10 Go Happy Club indexing requests | #48 | Banner Goods clicks on small business queries; Go Happy Club pages moving to indexed | 0 | 2027-01-11 | |
| 21 | 2026-12-31 | both | Scheduled Search Console job: sitemap submit on change, URL inspection, searches, ranked request list on the search-console-data branch; loop works unindexed pages first | #49 | Share of pages indexed on each site; impressions | 0 | 2027-01-14 | Waits on the Google key |
| 22 | 2027-01-01 | gohappyclub.com | Links from the 11 indexed pages to the unindexed guides that had one link or none (related guides on 7 guides, home links the tools hub, mockup tool and school spirit guide) | PR_PENDING | Those pages move from Discovered or unknown to indexed in SUMMARY.md | 0 | 2027-01-08 | |
