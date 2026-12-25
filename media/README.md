# Media library

One private, Dropbox-style place for the images, video, PDFs and fonts that every SEO Machine
site uses. It's a Cloudflare Worker (`seo-machine-media`) in front of one R2 bucket
(`seo-machine-media`).

## Folders

| Folder | What goes there | Served to the public? |
|---|---|---|
| `gohappyclub.com/`, `bannergoods.com/`, ... | One folder per site, named after its domain | Yes |
| `shared/` | Anything every site can use: logos, fonts, product photos | Yes |
| `_private/` | Working files, client artwork, anything not for the web | No, only inside the library |

## Using it

Open the library's address and sign in with the password. Then, like Dropbox:

- **Upload:** drag files or whole folders onto the page, use the Upload button, or paste an image.
- **Browse:** pick a site in the sidebar, click into folders, and use the breadcrumb to go back up.
  Switch between list and grid with the buttons at the top right.
- **Find:** the search box looks through every folder at once.
- **Share a file with a site:** click 🔗 on any file to copy its public link, then use it in a page.
- **Preview:** click a file to see images, video, audio and PDFs in place.
- **Tidy up:** right-click or use ⋯ to rename, move or delete. Tick several files to move, download
  or delete them together.

## Links the sites use

- `https://seo-machine-media.<account>.workers.dev/f/<folder>/<file>` works for any public file.
- Optional per-site address: attach `media.<domain>` (for example `media.gohappyclub.com`) to the
  Worker as a custom domain. Then `https://media.gohappyclub.com/hero.jpg` serves
  `gohappyclub.com/hero.jpg`, and falls back to `shared/hero.jpg`, so images load from the site's
  own domain.

Files are cached at the edge for a day. Uploads go up to 100 MB each on the Workers free plan.

## Setting it up (once)

1. **Turn on R2** in the Cloudflare dashboard (R2 Object Storage). Cloudflare asks for a payment
   method; the first 10 GB of storage each month is free.
2. Claude then creates the `seo-machine-media` bucket, a folder for each site and `shared/`, and
   deploys the Worker.
3. **Set the password yourself:** Workers & Pages > seo-machine-media > Settings > Variables and
   Secrets > Add, type Secret, name `ADMIN_PASSWORD`. Until it's set, the library stays locked.

## How sign-in works

The password lives only in the Worker secret. Signing in sets a cookie that lasts 30 days
(HttpOnly, Secure, SameSite=Strict), signed with the password, so changing the password signs
every browser out. `tests/media.test.mjs` covers sign-in, uploads, public and private serving,
renames, moves and deletes.
