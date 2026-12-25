import assert from "node:assert/strict";
import { test } from "node:test";
import { endpoint, money, productCards, productsByHandle, productsInCollection, shopifyConfig } from "../lib/shopify.mjs";

const product = (handle, price, opts = {}) => ({
  id: `gid://shopify/Product/${handle}`,
  handle,
  title: opts.title ?? handle,
  description: opts.description ?? "",
  onlineStoreUrl: null,
  featuredImage: { url: `https://cdn.shopify.com/${handle}.jpg`, altText: "", width: 1000, height: 800 },
  priceRange: { minVariantPrice: { amount: price, currencyCode: "USD" }, maxVariantPrice: { amount: opts.max ?? price, currencyCode: "USD" } },
  variants: { nodes: opts.variants ?? [{ id: `gid://shopify/ProductVariant/${handle}-1`, title: "Default Title", availableForSale: true, price: { amount: price, currencyCode: "USD" } }] },
});

test("shopify: off without a store, and checks the store address", () => {
  assert.equal(shopifyConfig({}), null);
  assert.equal(shopifyConfig({ shopify: { store: "" } }), null);
  const cfg = shopifyConfig({ shopify: { store: "https://Happy-Club.myshopify.com/" } });
  assert.equal(cfg.store, "happy-club.myshopify.com");
  assert.equal(endpoint(cfg), "https://happy-club.myshopify.com/api/2026-10/graphql.json");
  assert.throws(() => shopifyConfig({ shopify: { store: "gohappyclub.com" } }), /myshopify\.com/);
});

test("shopify: products by handle keep their order and skip missing ones", async () => {
  const cfg = shopifyConfig({ shopify: { store: "order-test.myshopify.com", storefront_token: "public-token" } });
  let sent;
  const fakeFetch = async (url, init) => {
    sent = { url, init };
    return new Response(JSON.stringify({ data: { p0: product("tote", "18.0"), p1: null, p2: product("cap", "24.0") } }));
  };
  const list = await productsByHandle(cfg, ["tote", " missing ", "cap"], fakeFetch);
  assert.deepEqual(list.map((p) => p.handle), ["tote", "cap"]);
  assert.equal(sent.init.headers["x-shopify-storefront-access-token"], "public-token");
  assert.match(JSON.parse(sent.init.body).query, /product\(handle: "tote"\)/);
});

test("shopify: a collection and Shopify errors", async () => {
  const cfg = shopifyConfig({ shopify: { store: "collection-test.myshopify.com" } });
  const ok = async () => new Response(JSON.stringify({ data: { collection: { products: { nodes: [product("sock", "12")] } } } }));
  assert.equal((await productsInCollection(cfg, "frontpage", 4, ok)).length, 1);
  const bad = async () => new Response(JSON.stringify({ errors: [{ message: "Access denied" }] }));
  await assert.rejects(() => productsInCollection(cfg, "other", 4, bad), /Access denied/);
});

test("shopify: product cards carry the price, options, Buy button and structured data", () => {
  const cfg = shopifyConfig({ shopify: { store: "cards-test.myshopify.com" } });
  const hat = product("hat", "20.0", {
    max: "25.0",
    title: "Dad hat <logo>",
    description: "Six-panel cotton cap.\nEmbroidered front.",
    variants: [
      { id: "gid://shopify/ProductVariant/1", title: "Navy", availableForSale: true, price: { amount: "20.0", currencyCode: "USD" } },
      { id: "gid://shopify/ProductVariant/2", title: "Black", availableForSale: false, price: { amount: "25.0", currencyCode: "USD" } },
    ],
  });
  const html = productCards(cfg, [hat], "https://gohappyclub.com/shop/");
  assert.match(html, /From \$20\.00/);
  assert.match(html, /Dad hat &lt;logo&gt;/);
  assert.match(html, /Six-panel cotton cap\. Embroidered front\./, "line breaks in a description stay a space");
  assert.match(html, /Black · \$25\.00 \(sold out\)/);
  assert.match(html, /data-shop-buy/);
  assert.match(html, /"@type":"Product"/);
  assert.doesNotMatch(html, /\n\s*\n/, "no blank lines, so Markdown keeps it as one HTML block");
  assert.equal(productCards(cfg, [], "/"), "");
  assert.equal(money({ amount: "9.5", currencyCode: "USD" }), "$9.50");
});
