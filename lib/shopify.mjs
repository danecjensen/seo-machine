// Shopify products on any SEO Machine site, through Shopify's Storefront API (the "headless" way):
// the site stays on Cloudflare, Shopify holds the products, and buyers pay on Shopify's checkout.
//
// Off until a site's _config.yml has a `shopify:` block:
//   shopify:
//     store: your-store.myshopify.com    # the store's myshopify.com address
//     storefront_token: ""                # optional public token from Shopify's Headless channel
//     api_version: "2026-10"              # optional
//
// Then any page can show products, rendered into the HTML at build time so search engines and AI
// assistants see them, with a Buy button that sends the buyer to Shopify's checkout:
//   {% shopify_products "canvas-tote, dad-hat" %}     products by handle, in that order
//   {% shopify_collection "frontpage" 8 %}            the first N products of a collection

const API_VERSION = "2026-10";

export function shopifyConfig(config) {
  const s = config?.shopify;
  if (!s || !s.store) return null;
  const store = String(s.store).replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(store)) throw new Error(`shopify.store should look like your-store.myshopify.com, not "${s.store}"`);
  return { store, token: s.storefront_token || "", apiVersion: String(s.api_version || API_VERSION), currency: s.currency };
}

const PRODUCT_FIELDS = `
  id handle title description onlineStoreUrl
  featuredImage { url altText width height }
  priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount currencyCode } }
  variants(first: 50) { nodes { id title availableForSale price { amount currencyCode } } }
`;

export function endpoint(cfg) {
  return `https://${cfg.store}/api/${cfg.apiVersion}/graphql.json`;
}

function headers(cfg) {
  const h = { "content-type": "application/json" };
  if (cfg.token) h["x-shopify-storefront-access-token"] = cfg.token;
  return h;
}

async function gql(cfg, query, variables, fetchImpl = fetch) {
  const res = await fetchImpl(endpoint(cfg), { method: "POST", headers: headers(cfg), body: JSON.stringify({ query, variables }) });
  if (!res.ok) throw new Error(`Shopify answered ${res.status}`);
  const body = await res.json();
  if (body.errors?.length) throw new Error(`Shopify: ${body.errors.map((e) => e.message).join("; ")}`);
  return body.data;
}

const cache = new Map();

/** Products by handle, in the order given. Missing handles are skipped. */
export async function productsByHandle(cfg, handles, fetchImpl) {
  const list = handles.map((h) => h.trim()).filter(Boolean);
  const key = `${cfg.store}|h|${list.join(",")}`;
  if (cache.has(key)) return cache.get(key);
  const fields = list.map((h, i) => `p${i}: product(handle: ${JSON.stringify(h)}) { ${PRODUCT_FIELDS} }`).join("\n");
  const data = list.length ? await gql(cfg, `query { ${fields} }`, {}, fetchImpl) : {};
  const out = list.map((_, i) => data[`p${i}`]).filter(Boolean);
  cache.set(key, out);
  return out;
}

/** The first `limit` products of a collection. */
export async function productsInCollection(cfg, handle, limit = 12, fetchImpl) {
  const n = Math.max(1, Math.min(50, Number(limit) || 12));
  const key = `${cfg.store}|c|${handle}|${n}`;
  if (cache.has(key)) return cache.get(key);
  const data = await gql(cfg, `query($h: String!, $n: Int!) { collection(handle: $h) { products(first: $n) { nodes { ${PRODUCT_FIELDS} } } } }`, { h: handle, n }, fetchImpl);
  const out = data.collection?.products?.nodes ?? [];
  cache.set(key, out);
  return out;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function money({ amount, currencyCode }) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode }).format(Number(amount));
  } catch {
    return `${amount} ${currencyCode}`;
  }
}

function priceLabel(p) {
  const lo = p.priceRange.minVariantPrice, hi = p.priceRange.maxVariantPrice;
  return Number(lo.amount) === Number(hi.amount) ? money(lo) : `From ${money(lo)}`;
}

function sized(url, width) {
  return url ? `${url}${url.includes("?") ? "&" : "?"}width=${width}` : "";
}

/** Product cards plus Product structured data. `pageUrl` is the absolute URL of the page. */
export function productCards(cfg, products, pageUrl) {
  if (!products.length) return "";
  const cards = products.map((p) => {
    const variants = p.variants.nodes;
    const avail = variants.filter((v) => v.availableForSale);
    const first = avail[0] ?? variants[0];
    const img = p.featuredImage;
    // One line: the card is flattened below, which would otherwise glue words across line breaks.
    const desc = (p.description ?? "").replace(/\s+/g, " ").trim();
    const select = variants.length > 1
      ? `<label class="shop-v"><span>Option</span><select data-shop-variant>${variants.map((v) => `<option value="${esc(v.id)}"${v.availableForSale ? "" : " disabled"}${v === first ? " selected" : ""}>${esc(v.title)} · ${esc(money(v.price))}${v.availableForSale ? "" : " (sold out)"}</option>`).join("")}</select></label>`
      : `<input type="hidden" data-shop-variant value="${esc(first?.id)}">`;
    return `<li class="shop-card">
${img ? `<img src="${esc(sized(img.url, 600))}" alt="${esc(img.altText || p.title)}" width="600" height="${img.width && img.height ? Math.round(600 * img.height / img.width) : 600}" loading="lazy">` : ""}
<h3>${esc(p.title)}</h3>
<p class="shop-price">${esc(priceLabel(p))}</p>
${desc ? `<p class="shop-desc">${esc(desc.length > 160 ? desc.slice(0, 157).trimEnd() + "..." : desc)}</p>` : ""}
${select}
<button type="button" class="shop-buy" data-shop-buy${avail.length ? "" : " disabled"}>${avail.length ? "Buy now" : "Sold out"}</button>
</li>`;
  }).join("\n");

  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.title,
        description: p.description || undefined,
        image: p.featuredImage?.url,
        url: p.onlineStoreUrl || pageUrl,
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: p.priceRange.minVariantPrice.currencyCode,
          lowPrice: p.priceRange.minVariantPrice.amount,
          highPrice: p.priceRange.maxVariantPrice.amount,
          offerCount: p.variants.nodes.length,
          availability: p.variants.nodes.some((v) => v.availableForSale) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
    })),
  };

  return `<div class="shop" data-shop-endpoint="${esc(endpoint(cfg))}"${cfg.token ? ` data-shop-token="${esc(cfg.token)}"` : ""}>
<style>${SHOP_CSS}</style>
<ul class="shop-grid">
${cards}
</ul>
<p class="shop-note" data-shop-msg role="status"></p>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<script>${BUY_JS}</script>
</div>`.replace(/\n\s*/g, "");
}

const SHOP_CSS = `.shop-grid{list-style:none;padding:0;margin:1.5rem 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:1.25rem}.shop-card{border:1px solid rgba(127,127,127,.25);border-radius:.75rem;padding:1rem;display:flex;flex-direction:column;gap:.4rem}.shop-card img{width:100%;height:auto;border-radius:.5rem;aspect-ratio:1;object-fit:cover}.shop-card h3{margin:.25rem 0 0;font-size:1.05rem}.shop-price{font-weight:700;margin:0}.shop-desc{margin:0;font-size:.92rem;opacity:.85}.shop-v{display:flex;flex-direction:column;font-size:.85rem;gap:.2rem}.shop-buy{margin-top:auto;padding:.65rem 1rem;border:0;border-radius:.5rem;font-weight:700;cursor:pointer;background:#111;color:#fff}.shop-buy[disabled]{opacity:.5;cursor:not-allowed}.shop-note{min-height:1.2em;font-size:.9rem}`;

// Runs in the browser: one click makes a Shopify cart with the chosen variant and goes to its checkout.
const BUY_JS = `(function(){var s=document.currentScript.closest('.shop');if(!s||s.dataset.ready)return;s.dataset.ready=1;var ep=s.dataset.shopEndpoint,tok=s.dataset.shopToken,msg=s.querySelector('[data-shop-msg]');s.addEventListener('click',function(e){var b=e.target.closest('[data-shop-buy]');if(!b)return;var card=b.closest('.shop-card'),v=card.querySelector('[data-shop-variant]').value;b.disabled=true;var t=b.textContent;b.textContent='Opening checkout...';var h={'content-type':'application/json'};if(tok)h['x-shopify-storefront-access-token']=tok;fetch(ep,{method:'POST',headers:h,body:JSON.stringify({query:'mutation($l:[CartLineInput!]){cartCreate(input:{lines:$l}){cart{checkoutUrl} userErrors{message}}}',variables:{l:[{merchandiseId:v,quantity:1}]}})}).then(function(r){return r.json()}).then(function(j){var c=j&&j.data&&j.data.cartCreate;if(c&&c.cart&&c.cart.checkoutUrl){location.href=c.cart.checkoutUrl;return}throw new Error((c&&c.userErrors&&c.userErrors[0]&&c.userErrors[0].message)||'Checkout is not available right now.')}).catch(function(err){msg.textContent=err.message||'Checkout is not available right now.';b.disabled=false;b.textContent=t})})})();`;
