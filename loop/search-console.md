# Search Console on a schedule

`.github/workflows/search-console.yml` works Google Search Console for every live site (every
folder in `sites/` except `*.example`, and any site with `search_console: false` in its
`_config.yml`) every 4 hours, with no browser and no Claude session:

- **Sitemaps:** reads the live `sitemap.xml` and submits it again when its newest `<lastmod>` is
  newer than Google's last read or submit.
- **Index status:** inspects pages with the URL Inspection API: new pages first, pages that aren't
  indexed every 12 hours, indexed pages every 3 days. Google allows 2,000 inspections a day and
  600 a minute per site; the job uses at most 120 per site per run.
- **Searches:** the last 28 days of queries and pages, with clicks, impressions and position.
- **Bing and others:** IndexNow already runs on every production deploy (`scripts/deploy.mjs`).

Results go to the `search-console-data` branch:

| File | What it holds |
|---|---|
| `SUMMARY.md` | indexed vs not and why, sitemap status, top searches, searches almost on page one |
| `REQUEST-INDEXING.md` | pages still worth a manual "Request indexing", ranked, about 10 a day per site |
| `<domain>.json` | the full state per site |

Read them with `gh api repos/danecjensen/seo-machine/contents/SUMMARY.md?ref=search-console-data --jq .content | base64 -d`.

What no API can do: Google's Indexing API only accepts pages with `JobPosting` or `BroadcastEvent`
data, so it isn't used here, and "Request indexing" in URL inspection has no API. That step stays
manual, from `REQUEST-INDEXING.md`, in a browser signed in to Search Console.

## Dane's steps: the Google key (about 10 minutes, once)

The key is a password for this job. Never paste it into a chat or commit it.

1. Open https://console.cloud.google.com, sign in, and create a project (for example `seo-machine`).
2. In that project, open **APIs & Services > Library**, search **Google Search Console API**, and
   press **Enable**.
3. Open **IAM & Admin > Service Accounts > Create service account**. Name it `seo-machine-search-console`.
   Skip the optional role and user steps, and press **Done**. Copy its email (it ends in
   `.iam.gserviceaccount.com`).
4. Open that service account, go to **Keys > Add key > Create new key > JSON**. A file downloads.
5. In Search Console, for **gohappyclub.com** and then **bannergoods.com**: **Settings > Users and
   permissions > Add user**, paste the service account email, and choose **Full**. Full is the
   least access that can submit a sitemap; Restricted can read reports but can't submit.
6. In GitHub: **danecjensen/seo-machine > Settings > Secrets and variables > Actions > New repository
   secret**. Name: `GSC_SERVICE_ACCOUNT_JSON`. Value: the whole contents of the downloaded file.
   Save, then delete the downloaded file from your computer.
7. Optional: **Actions > Search Console > Run workflow** to run it now instead of waiting for the
   next 4-hour slot.

To stop it, delete the secret or remove the service account from Search Console.
