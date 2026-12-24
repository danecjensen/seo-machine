---
title: "Swag Quantity Calculator: How Much to Order"
heading: "Swag quantity calculator"
description: "A free swag quantity calculator: enter your headcount, how many will take one and your spares, and see how many hats, totes, socks or blankets to order."
date: 2026-12-19
keyword: "swag quantity calculator"
lede: "Work out how many promotional products to order in a few seconds, then split the total across colors or designs."
faq:
  - q: "How do I work out how much swag to order?"
    a: "Start with the number of people you expect, multiply by the share who will take one, add a few spares for late additions, and round up. The calculator on this page does the math and splits the total across colors or designs."
  - q: "Should I order extra promotional products?"
    a: "A few spares usually cost less than a second small order. How many depends on how sure your headcount is, so set the spares to what feels safe for your event."
  - q: "Can I put the swag calculator on my own website?"
    a: "Yes. Copy the embed code on this page into your site's HTML. The calculator shows in a frame with a small link back to Happy Club, and it sends nothing anywhere."
  - q: "Does the calculator save or send my numbers?"
    a: "No. It runs in your browser, and nothing you type is sent anywhere."
---

This free swag quantity calculator tells you how many promotional products to order for an event, a team or a gift list. Enter the people you expect, the share who will take one and the spares you want, and it gives you a total for each product and a split across colors or designs. It runs in your browser, so nothing you type is sent anywhere.

<style>.calc fieldset{border:1px solid #cbd5e1;border-radius:.4rem;max-width:32rem}.calc fieldset label{display:inline-flex;align-items:center;gap:.35rem;margin-right:1rem}.calc input[type=checkbox]{width:auto}.calc-result{margin:1rem 0 2rem;padding:1rem 1.25rem;border-radius:.6rem;background:rgba(148,163,184,.15);max-width:32rem}</style>

<form id="swag-calc" class="calc" onsubmit="return false">
  <p><label for="people">People you expect</label><br><input id="people" type="number" min="1" step="1" value="100" inputmode="numeric"></p>
  <p><label for="take">Share who will take one (%)</label><br><input id="take" type="number" min="1" max="100" step="1" value="100" inputmode="numeric"></p>
  <p><label for="spares">Spares for late additions (%)</label><br><input id="spares" type="number" min="0" max="100" step="1" value="5" inputmode="numeric"></p>
  <p><label for="splits">Colors or designs to split across</label><br><input id="splits" type="number" min="1" max="12" step="1" value="1" inputmode="numeric"></p>
  <fieldset>
    <legend>Products</legend>
    <label><input type="checkbox" name="product" value="Hats" checked> Hats</label>
    <label><input type="checkbox" name="product" value="Tote bags" checked> Tote bags</label>
    <label><input type="checkbox" name="product" value="Socks"> Socks</label>
    <label><input type="checkbox" name="product" value="Blankets"> Blankets</label>
  </fieldset>
</form>

<div id="swag-result" class="calc-result" aria-live="polite"></div>

<script>
(function () {
  var form = document.getElementById("swag-calc");
  var out = document.getElementById("swag-result");
  function num(id, min, max) {
    var v = parseFloat(document.getElementById(id).value);
    if (isNaN(v)) v = min;
    return Math.min(Math.max(v, min), max);
  }
  function render() {
    var people = Math.round(num("people", 1, 1000000));
    var take = num("take", 1, 100) / 100;
    var spares = num("spares", 0, 100) / 100;
    var splits = Math.round(num("splits", 1, 12));
    var each = Math.ceil(people * take * (1 + spares));
    var per = Math.ceil(each / splits);
    var picked = Array.prototype.filter.call(form.querySelectorAll("input[name=product]"), function (b) { return b.checked; });
    if (!picked.length) { out.textContent = "Pick at least one product."; return; }
    var lines = picked.map(function (b) {
      return "<li><strong>" + b.value + ":</strong> " + each + (splits > 1 ? " (" + per + " in each of " + splits + " colors or designs, " + per * splits + " in all)" : "") + "</li>";
    });
    out.innerHTML = "<p>Order about <strong>" + each + "</strong> of each product:</p><ul>" + lines.join("") + "</ul>";
  }
  form.addEventListener("input", render);
  render();
})();
</script>

## How the calculator works

It multiplies the people you expect by the share who will take one, adds your spares and rounds up. If you split an order across colors or designs, it rounds each share up too, so every color has enough.

## Choosing the numbers

- **People you expect:** for staff or a team, use the headcount. For an event, use the number you expect through the door.
- **Share who will take one:** 100% for uniforms and gift lists. For a giveaway table, use what you saw at past events.
- **Spares:** a few extra for new hires, late sign-ups and lost items. Set more when your headcount is less certain.
- **Colors or designs:** split for different teams, departments or events that share one logo.

## Sizes

Most caps adjust to fit most adults, and socks fit almost everyone, so you rarely need a size breakdown for either. Read [custom hats](/products/custom-hats/) and [custom socks](/products/custom-socks/) for the styles.

## Put this calculator on your site

Event planners, HR teams and bloggers can show this calculator on their own pages for free. Copy the code below into your page's HTML. It shows the calculator in a frame with a small link back to this page, and it sends nothing anywhere.

<textarea readonly aria-label="Embed code for the swag quantity calculator" rows="4" style="width:100%;max-width:40rem;font-family:monospace;font-size:.85rem" onclick="this.select()">&lt;iframe src="https://gohappyclub.com/embed/swag-quantity-calculator/" title="Swag quantity calculator" width="100%" height="520" style="border:1px solid #e5e7eb;border-radius:8px;max-width:640px" loading="lazy"&gt;&lt;/iframe&gt;</textarea>

## Next steps

Take the numbers to a quote: [sign up](/signup/) and tell us the products, the quantities and your date, and you'll get a free quote and a proof. For ideas on what to hand out, read [trade show giveaways people keep](/guides/trade-show-giveaways-people-keep/) and [new hire welcome kit ideas](/guides/new-hire-welcome-kit-ideas/).
