---
title: "Trade Show Booth Checklist and Planner"
heading: "Trade show booth checklist and planner"
description: "A free trade show booth checklist and planner: signage, table covers, banners, giveaways, lead capture and the booth kit, sized to your booth, with a countdown."
date: 2026-12-21
keyword: "trade show booth checklist"
lede: "Everything you need to show off your company at a trade show, in one checklist that fits your booth and counts down to the day."
faq:
  - q: "What do I need for a trade show booth?"
    a: "Signage people can read from the aisle (a table cover, a banner stand and a backdrop for a full booth), giveaways, a way to capture leads, a booth kit of power, tape and chargers, and a plan for shipping, setup and follow-up. The checklist on this page lists them for your booth size."
  - q: "What should go on a trade show table?"
    a: "A cover or fitted tablecloth with your logo, a small sign that says who you are and what you do, a QR code or sign-up sheet for leads, and your giveaways laid out so people can pick one up."
  - q: "Does the planner save my checklist?"
    a: "Your ticks are saved in this browser only, so you can come back to the list. Nothing is sent anywhere."
---

This free trade show booth checklist covers everything you need to show off your company at an event: signage, table covers and banners, giveaways, lead capture, the booth kit and the logistics. Pick your booth type and your show date, and the planner builds the list for your booth and counts down the days. Tick items off as you go. Your ticks stay in this browser, and nothing is sent anywhere.

<style>.plan-controls{display:grid;gap:.75rem;max-width:32rem;margin:1rem 0}.plan-summary{margin:1rem 0;padding:1rem 1.25rem;border-radius:.6rem;background:rgba(148,163,184,.15);max-width:40rem}.plan-group{margin:1.5rem 0}.plan-group h3{margin-bottom:.5rem}.plan-item{display:flex;gap:.6rem;align-items:flex-start;margin:.4rem 0}.plan-item input{width:auto;margin-top:.35rem}.plan-item small{display:block;opacity:.75}.plan-actions button{font:inherit;padding:.45rem .9rem;border-radius:.4rem;border:1px solid #94a3b8;background:transparent;cursor:pointer;margin-right:.5rem}@media print{.plan-controls,.plan-actions,header,footer,nav{display:none}}</style>

<form class="plan-controls" onsubmit="return false">
  <label for="plan-date">Show date</label>
  <input id="plan-date" type="date">
  <label for="plan-booth">Booth type</label>
  <select id="plan-booth">
    <option value="table">Tabletop (a table, no booth walls)</option>
    <option value="small" selected>Standard booth (a 10 by 10 foot space)</option>
    <option value="large">Large booth (10 by 20 feet or more)</option>
  </select>
  <label for="plan-visitors">Visitors you hope to talk to</label>
  <input id="plan-visitors" type="number" min="0" step="10" value="200" inputmode="numeric">
</form>

<div id="plan-summary" class="plan-summary" aria-live="polite"></div>
<div id="plan-list"></div>
<p class="plan-actions"><button type="button" id="plan-print">Print the checklist</button><button type="button" id="plan-reset">Clear my ticks</button></p>

<script>
(function () {
  var groups = [
    ["Signage and display", [
      ["cover", "Table cover or fitted tablecloth with your logo", "Measure the table the venue provides before you order.", "table small large"],
      ["banner", "Retractable banner stand", "Put your name and one line on what you do at eye level.", "table small large"],
      ["backdrop", "Backdrop or back wall graphic", "The first thing people see from the aisle.", "small large"],
      ["hanging", "Hanging sign or tall flag", "Helps people find you across a busy hall.", "large"],
      ["tablesign", "Small table sign or easel sign", "Your name, what you do and your offer.", "table small large"],
      ["qr", "QR code sign for your offer or sign-up page", "", "table small large"],
      ["prices", "Price list or menu board, if you sell at the booth", "", "table small large"]
    ]],
    ["Giveaways and merch", [
      ["giveaways", "Giveaways for visitors", "", "table small large"],
      ["totes", "Tote bags so visitors can carry everything", "A bag with your logo keeps going after the show.", "table small large"],
      ["staff", "Matching hats or shirts for your staff", "Makes your team easy to spot.", "table small large"],
      ["premium", "A premium gift for your best leads", "Something people keep, like a blanket.", "small large"]
    ]],
    ["Lead capture", [
      ["leads", "Lead form, scanning app or sign-up sheet", "", "table small large"],
      ["cards", "Business cards", "", "table small large"],
      ["handout", "One-page handout", "", "table small large"],
      ["drawing", "Prize drawing box, if you run one", "", "table small large"]
    ]],
    ["Booth kit", [
      ["power", "Extension cord and power strip", "", "table small large"],
      ["chargers", "Phone and tablet chargers", "", "table small large"],
      ["fix", "Tape, zip ties, scissors and safety pins", "", "table small large"],
      ["clean", "Wipes and a trash bag", "", "table small large"],
      ["lights", "Clip-on or stand lights", "", "small large"],
      ["floor", "Rug or flooring, if the venue allows it", "", "large"],
      ["water", "Water and snacks for your staff", "", "table small large"]
    ]],
    ["Logistics", [
      ["confirm", "Booth number, setup and teardown times confirmed", "", "table small large"],
      ["ship", "Shipping to the venue and the return trip planned", "", "table small large"],
      ["schedule", "Staff schedule with breaks", "", "table small large"],
      ["layout", "A photo or sketch of your booth layout", "", "table small large"],
      ["followup", "Follow-up email ready to send to your leads", "", "table small large"]
    ]]
  ];
  var key = "gohappyclub-booth-planner";
  var ticks = {};
  try { ticks = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { ticks = {}; }
  var date = document.getElementById("plan-date");
  var booth = document.getElementById("plan-booth");
  var visitors = document.getElementById("plan-visitors");
  var list = document.getElementById("plan-list");
  var summary = document.getElementById("plan-summary");
  function save() { try { localStorage.setItem(key, JSON.stringify(ticks)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render() {
    var type = booth.value;
    var n = Math.max(0, Math.round(parseFloat(visitors.value) || 0));
    var html = "", total = 0, done = 0;
    groups.forEach(function (g) {
      var items = g[1].filter(function (it) { return it[3].split(" ").indexOf(type) >= 0; });
      html += '<div class="plan-group"><h3>' + esc(g[0]) + "</h3>";
      items.forEach(function (it) {
        var note = it[2];
        if (it[0] === "giveaways") note = "Up to " + n + " if every visitor takes one. Work out a closer number with the swag quantity calculator.";
        total++; if (ticks[it[0]]) done++;
        html += '<label class="plan-item"><input type="checkbox" data-id="' + it[0] + '"' + (ticks[it[0]] ? " checked" : "") + "><span>" + esc(it[1]) + (note ? "<small>" + esc(note) + "</small>" : "") + "</span></label>";
      });
      html += "</div>";
    });
    list.innerHTML = html;
    var left = "";
    if (date.value) {
      var days = Math.ceil((new Date(date.value + "T00:00:00") - new Date()) / 864e5);
      left = days > 0 ? "<strong>" + days + " days</strong> until the show. " : days === 0 ? "<strong>The show is today.</strong> " : "The show date has passed. ";
    }
    summary.innerHTML = left + "<strong>" + done + " of " + total + "</strong> items ticked off.";
  }
  list.addEventListener("change", function (e) {
    var id = e.target.getAttribute && e.target.getAttribute("data-id");
    if (!id) return;
    if (e.target.checked) ticks[id] = true; else delete ticks[id];
    save(); render();
  });
  [date, booth, visitors].forEach(function (el) { el.addEventListener("input", render); el.addEventListener("change", render); });
  document.getElementById("plan-print").addEventListener("click", function () { window.print(); });
  document.getElementById("plan-reset").addEventListener("click", function () { ticks = {}; save(); render(); });
  render();
})();
</script>

## How to use the checklist

Start with the signage, because it's what people see first and often what takes longest to make. Then sort out giveaways and lead capture, and pack the booth kit last. The countdown tells you how much time you have, so you can see early when something needs to be ordered.

## Signage that works from the aisle

People decide in a few seconds whether to stop. Put your name and one plain line about what you do at eye level, on the banner stand or the backdrop. A table cover with your logo makes even a plain table look like yours. Keep the words few and the letters big.

## Giveaways people keep

A giveaway that goes home and gets used keeps your name in front of people after the show. Tote bags, hats and socks all travel well. Read [trade show giveaways people keep](/guides/trade-show-giveaways-people-keep/) for ideas, see your logo on them with the [logo mockup generator](/tools/logo-mockup-generator/), and work out how many with the [swag quantity calculator](/tools/swag-quantity-calculator/).

## Ready to order

Happy Club makes [custom hats](/products/custom-hats/), [tote bags](/products/custom-tote-bags/), [socks](/products/custom-socks/) and [blankets](/products/custom-blankets/) with your logo. [Sign up](/signup/) and tell us your show date up front, so we can plan around it.
