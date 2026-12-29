---
title: "Merch Table Planner: How Much Merch to Bring"
heading: "Merch table planner"
description: "A free merch table planner for bands and makers: enter your shows, crowd and products to see how much merch to bring, plus a packing checklist."
date: 2026-12-21
keyword: "merch table planner"
lede: "Estimate how many hats, totes, socks and blankets to bring to your shows, then pack the table from one checklist."
faq:
  - q: "How much merch should I bring to a show?"
    a: "Start from the crowd you expect, the share who usually stop at your table and the share of those who buy. Multiply them, then by the items each buyer takes, and split the total across your products. Your own past shows are the best guide, so change the starting numbers to match them."
  - q: "What should I pack for a merch table?"
    a: "A table and a cover if the venue doesn't supply them, a price sign, a way to display hats and totes at eye level, a card reader and cash for change, bags, a light, and your stock sorted by product and size. The checklist on this page covers the rest."
  - q: "Are the starting numbers in the planner averages?"
    a: "No. They are placeholders to show how the math works. Crowds and buying habits vary a lot between venues, so set them from your own shows."
  - q: "Can I put the merch table planner on my own site?"
    a: "Yes. Copy the embed code on this page into your site's HTML. The planner shows in a frame with a small link back to Banner Goods, and it sends nothing anywhere."
  - q: "Does the planner save or send my numbers?"
    a: "Your checklist ticks are saved in this browser only, so you can come back to them. Nothing you type is sent anywhere."
---

This free merch table planner helps bands, makers and small brands work out how much merch to bring to a run of shows, markets or pop-ups. Enter the number of shows, the crowd you expect, how many people stop at your table and how many of those buy, and it estimates how many of each product to pack. Below it is a checklist for everything else the table needs. It runs in your browser, so nothing you type is sent anywhere.

<style>.mtp input,.mtp select{max-width:10rem}.mtp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.25rem 1.25rem;max-width:44rem}.mtp-products td,.mtp-products th{padding:.3rem .5rem;text-align:left}.mtp-products input{width:5rem}.mtp-out{margin:1rem 0 2rem;padding:1rem 1.25rem;border-radius:.6rem;background:rgba(148,163,184,.15);max-width:44rem}.mtp-check{list-style:none;padding-left:0}.mtp-check li{margin:.3rem 0}.mtp-check input{width:auto;margin-right:.5rem}@media print{.mtp-noprint{display:none}}</style>

<form id="mtp" class="mtp" onsubmit="return false">
  <div class="mtp-grid">
    <p><label for="mtp-shows">Shows on this run</label><br><input id="mtp-shows" type="number" min="1" step="1" value="5" inputmode="numeric"></p>
    <p><label for="mtp-crowd">People at a typical show</label><br><input id="mtp-crowd" type="number" min="1" step="1" value="200" inputmode="numeric"></p>
    <p><label for="mtp-stop">Share who stop at the table (%)</label><br><input id="mtp-stop" type="number" min="0" max="100" step="1" value="20" inputmode="numeric"></p>
    <p><label for="mtp-buy">Share of those who buy (%)</label><br><input id="mtp-buy" type="number" min="0" max="100" step="1" value="40" inputmode="numeric"></p>
    <p><label for="mtp-items">Items each buyer takes</label><br><input id="mtp-items" type="number" min="1" max="10" step="0.1" value="1.3" inputmode="decimal"></p>
    <p><label for="mtp-buffer">Extra stock in case it goes well (%)</label><br><input id="mtp-buffer" type="number" min="0" max="200" step="1" value="15" inputmode="numeric"></p>
  </div>
  <p>The starting numbers are placeholders, not averages. Set them from your own past shows.</p>
  <table class="mtp-products">
    <thead><tr><th>Product</th><th>Bring it</th><th>Share of sales (%)</th></tr></thead>
    <tbody>
      <tr><td>Hats</td><td><input type="checkbox" data-p="Hats" checked aria-label="Bring hats"></td><td><input type="number" min="0" max="100" step="1" value="40" data-share="Hats" aria-label="Hats share of sales"></td></tr>
      <tr><td>Tote bags</td><td><input type="checkbox" data-p="Tote bags" checked aria-label="Bring tote bags"></td><td><input type="number" min="0" max="100" step="1" value="35" data-share="Tote bags" aria-label="Tote bags share of sales"></td></tr>
      <tr><td>Socks</td><td><input type="checkbox" data-p="Socks" checked aria-label="Bring socks"></td><td><input type="number" min="0" max="100" step="1" value="25" data-share="Socks" aria-label="Socks share of sales"></td></tr>
      <tr><td>Blankets</td><td><input type="checkbox" data-p="Blankets" aria-label="Bring blankets"></td><td><input type="number" min="0" max="100" step="1" value="10" data-share="Blankets" aria-label="Blankets share of sales"></td></tr>
    </tbody>
  </table>
</form>

<div id="mtp-out" class="mtp-out" aria-live="polite"></div>

<script>
(function(){
  var f=document.getElementById('mtp'),out=document.getElementById('mtp-out');
  function n(id){var v=parseFloat(document.getElementById(id).value);return isNaN(v)||v<0?0:v;}
  function calc(){
    var shows=Math.max(1,Math.round(n('mtp-shows'))),crowd=n('mtp-crowd'),stop=n('mtp-stop')/100,buy=n('mtp-buy')/100,items=n('mtp-items'),buf=n('mtp-buffer')/100;
    var buyers=crowd*stop*buy,perShow=buyers*items,total=perShow*shows*(1+buf);
    var rows=[],sum=0;
    f.querySelectorAll('input[data-p]').forEach(function(c){if(c.checked){var s=parseFloat(f.querySelector('input[data-share="'+c.dataset.p+'"]').value)||0;rows.push([c.dataset.p,s]);sum+=s;}});
    var h='<p><strong>About '+Math.round(buyers)+' buyers a show</strong>, taking about '+Math.round(perShow)+' items. Across '+shows+' show'+(shows>1?'s':'')+' with your extra stock, bring about <strong>'+Math.ceil(total)+' items</strong>.</p>';
    if(!rows.length){h+='<p>Pick at least one product to split the total.</p>';}
    else if(sum<=0){h+='<p>Give your products a share of sales to split the total.</p>';}
    else{h+='<ul>';rows.forEach(function(r){h+='<li>'+r[0]+': '+Math.ceil(total*r[1]/sum)+'</li>';});h+='</ul>';
      if(Math.round(sum)!==100){h+='<p>Your shares add up to '+Math.round(sum)+'%, so the planner scaled them to 100%.</p>';}}
    out.innerHTML=h;
  }
  f.addEventListener('input',calc);calc();
})();
</script>

## How the planner works

The planner multiplies the crowd at a typical show by the share who stop at your table, then by the share of those who buy. That gives buyers a show. It multiplies buyers by the items each one takes, then by the number of shows, and adds your extra stock. It splits the total across the products you bring by their share of sales.

When you're unsure, bring a careful amount and reorder what sells. Unsold stock ties up money, and a sold-out table at the last show is easier to fix than a van full of leftovers. Our guide on [how many hats to order for merch](/guides/how-many-hats-should-i-order-for-merch/) goes further on estimating.

## Merch table packing checklist

Tick items as you pack. Your ticks stay in this browser, so you can come back to the list before the next show.

<ul id="mtp-check" class="mtp-check">
  <li><label><input type="checkbox" data-k="table"> Table, if the venue doesn't supply one</label></li>
  <li><label><input type="checkbox" data-k="cover"> Table cover</label></li>
  <li><label><input type="checkbox" data-k="price"> One price sign with every item and bundle</label></li>
  <li><label><input type="checkbox" data-k="display"> A way to show hats and totes at eye level (rack, grid wall or hooks)</label></li>
  <li><label><input type="checkbox" data-k="samples"> One of each item out to touch and try on</label></li>
  <li><label><input type="checkbox" data-k="light"> A clip light or lantern for dark rooms</label></li>
  <li><label><input type="checkbox" data-k="card"> Card reader, charged, with a spare battery or cable</label></li>
  <li><label><input type="checkbox" data-k="cash"> Cash for change and a lockable box</label></li>
  <li><label><input type="checkbox" data-k="qr"> A sign with your payment handle or QR code</label></li>
  <li><label><input type="checkbox" data-k="bags"> Bags, or totes to sell as the bag</label></li>
  <li><label><input type="checkbox" data-k="bins"> Stock bins sorted by product, color and size</label></li>
  <li><label><input type="checkbox" data-k="count"> A count sheet to note what sold each night</label></li>
  <li><label><input type="checkbox" data-k="tape"> Tape, clips, zip ties, scissors and a marker</label></li>
  <li><label><input type="checkbox" data-k="mail"> A way to collect emails for the next run</label></li>
  <li><label><input type="checkbox" data-k="venue"> The venue's merch rules and any cut it takes, checked before the show</label></li>
</ul>

<p class="mtp-noprint"><button type="button" id="mtp-print">Print the checklist</button> <button type="button" id="mtp-clear">Clear ticks</button></p>

<script>
(function(){
  var key='bannergoods-merch-table-planner',list=document.getElementById('mtp-check'),saved={};
  try{saved=JSON.parse(localStorage.getItem(key)||'{}');}catch(e){}
  list.querySelectorAll('input[data-k]').forEach(function(c){c.checked=!!saved[c.dataset.k];c.addEventListener('change',function(){saved[c.dataset.k]=c.checked;try{localStorage.setItem(key,JSON.stringify(saved));}catch(e){}});});
  document.getElementById('mtp-print').addEventListener('click',function(){window.print();});
  document.getElementById('mtp-clear').addEventListener('click',function(){saved={};try{localStorage.removeItem(key);}catch(e){}list.querySelectorAll('input[data-k]').forEach(function(c){c.checked=false;});});
})();
</script>

## Put this planner on your site

Venues, booking agents, music blogs and maker markets can show this planner on their own pages for free. Copy the code below into your page's HTML. It shows the planner in a frame with a small link back to this page, and it sends nothing anywhere.

<textarea readonly aria-label="Embed code for the merch table planner" rows="4" style="width:100%;max-width:40rem;font-family:monospace;font-size:.85rem" onclick="this.select()">&lt;iframe src="https://bannergoods.com/embed/merch-table-planner/" title="Merch table planner" width="100%" height="640" style="border:1px solid #e5e7eb;border-radius:8px;max-width:680px" loading="lazy"&gt;&lt;/iframe&gt;</textarea>

## Set up the table to sell

A short, strong range sells better than a crowded table. Hang [custom hats](/products/custom-hats/) and [printed tote bags](/products/custom-tote-bags/) where people can see them from across the room, keep [logo socks](/products/custom-socks/) as a small add-on, and offer a bundle so people have a reason to buy two. Our guide on [how to sell merch at events](/guides/how-to-sell-merch-at-events/) covers display, prices and payment in more detail.

## Order in time

Custom merch is made to order, so tell us your first show date when you ask for a quote. Read [how ordering works](/how-it-works/), or [start a project](/signup/).
