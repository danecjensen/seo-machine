---
title: "Trade Show Booth Checklist and Logistics"
heading: "Trade show booth checklist and logistics planner"
description: "A free trade show booth checklist: signage, table covers and giveaways, plus logistics: deadlines, shipping, drayage, venue services and who can help."
date: 2026-12-21
keyword: "trade show booth checklist"
lede: "Everything you need to show off your company at a trade show: what to bring, when each deadline falls, and who runs what at the venue."
faq:
  - q: "What do I need for a trade show booth?"
    a: "Signage people can read from the aisle (a table cover, a banner stand and a backdrop for a full booth), giveaways, a way to capture leads, a booth kit of power, tape and chargers, and a plan for shipping, setup and follow-up. The checklist on this page lists them for your booth size."
  - q: "What should go on a trade show table?"
    a: "A cover or fitted tablecloth with your logo, a small sign that says who you are and what you do, a QR code or sign-up sheet for leads, and your giveaways laid out so people can pick one up."
  - q: "Who is the general contractor at a trade show?"
    a: "The show organizer picks an official services contractor, often called the general contractor. It handles material handling and the booth services you can order. Its name, order forms and deadlines are in the show's exhibitor kit."
  - q: "What is drayage at a trade show?"
    a: "Drayage, also called material handling, is moving your freight from the dock or the advance warehouse to your booth, storing your empty crates during the show and loading everything back out. The official contractor does it and bills by weight."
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


## Logistics: deadlines, venue and who can help

Pick your venue and, if you know it, your move-in day. The timeline counts back from move-in, using the planning guidance that Freeman, a large official services contractor, gives exhibitors. Your show's own dates are in its exhibitor kit, so check there before you book anything.

<style>.lx-controls{display:grid;gap:.75rem;max-width:32rem;margin:1rem 0}.lx-card{margin:1rem 0;padding:1rem 1.25rem;border-radius:.6rem;background:rgba(148,163,184,.15);max-width:40rem}.lx-card ul{margin:.4rem 0 .4rem 1.1rem}.lx-time li{margin:.35rem 0}</style>

<form class="lx-controls" onsubmit="return false">
  <label for="lx-movein">Move-in day (leave empty to use the show date above)</label>
  <input id="lx-movein" type="date">
  <label for="lx-venue">Venue</label>
  <select id="lx-venue">
    <option value="">Pick a venue</option>
    <option value="austin">Austin Convention Center (closed until 2029)</option>
    <option value="grb">George R. Brown Convention Center, Houston</option>
    <option value="gwcc">Georgia World Congress Center, Atlanta</option>
    <option value="javits">Javits Center, New York</option>
    <option value="lvcc">Las Vegas Convention Center</option>
    <option value="mccormick">McCormick Place, Chicago</option>
    <option value="occc">Orange County Convention Center, Orlando</option>
    <option value="other">Somewhere else</option>
  </select>
</form>

<div id="lx-time" class="lx-card" aria-live="polite"></div>
<div id="lx-venue-card" class="lx-card" aria-live="polite"></div>

<script>
(function () {
  var V = {
    austin: { name: "Austin Convention Center", runs: "The City of Austin", page: "https://www.austinconventioncenter.com/exhibit",
      own: ["Electrical, internet, telephone, water and drain, ordered from the center's online portal", "Food and drink through Austin Convention Center Catering, the exclusive caterer", "Rigging through Freeman Audio Visual, the exclusive rigging vendor"],
      note: "The center closed in April 2025 for rebuilding and is due to open again in early 2029, so Austin shows before then are in hotels and other venues. Get the order forms and deadlines from your show's exhibitor kit.",
      src: ["https://unconventionalatx.com/overview/", "https://www.austinconventioncenter.com/exhibit", "https://www.austinconventioncenter.com/services-0", "https://ops.austinconventioncenter.com/exhibitor_guidelines"] },
    grb: { name: "George R. Brown Convention Center", runs: "Houston First Corporation", page: "https://www.grbhouston.com/planners/grb-services/",
      own: ["Electrical, plumbing, internet and phone through Smart City Networks, the exclusive provider", "Booth cleaning, which is an exclusive service of the center", "Food and drink through Levy, the exclusive caterer", "Rigging through Staging Solutions"],
      note: "Smart City asks for a floor plan with every exhibitor order.",
      src: ["https://www.grbhouston.com/planners/grb-services/", "https://smartcitynetworks.com/venues-we-operate-in/george-r-brown-convention-center/"] },
    gwcc: { name: "Georgia World Congress Center", runs: "The Georgia World Congress Center Authority", page: "https://www.gwcc.com/exhibit/",
      own: ["Electrical, plumbing and cable TV through Edlen, the exclusive utility provider", "Internet and phone through CCLD Networks, the exclusive provider", "Food and drink through Levy, the exclusive caterer", "Rigging in ballrooms and general sessions through ON Site"],
      note: "The show organizer decides whether exhibitors may set up their own booths, use the show's contractor or bring their own contractor.",
      src: ["https://www.gwcc.com/services-our-partners/", "https://www.gwcc.com/wp-content/uploads/2026/10/GWCCA-Planning-Guide-10-26.pdf"] },
    javits: { name: "Javits Center", runs: "The New York Convention Center Operating Corporation", page: "https://www.javitscenter.com/exhibit",
      own: ["Electrical, internet, plumbing and cleaning, ordered from the Javits exhibitor portal", "Union carpenters, electricians, plumbers and freight handlers do the skilled work", "Food and drink through Cultivated, the exclusive caterer", "A FedEx Office print and ship center on site"],
      note: "The Javits exhibitor solutions team answers ordering questions on weekdays.",
      src: ["https://www.javitscenter.com/exhibit", "https://www.javitscenter.com/plan/services", "https://www.javitscenter.com/about/partners"] },
    lvcc: { name: "Las Vegas Convention Center", runs: "The Las Vegas Convention and Visitors Authority (LVCVA)", page: "https://www.vegasmeansbusiness.com/meeting-facilities/convention-and-conference-facilities/las-vegas-convention-center/",
      own: ["Internet, phone and cable TV through Cox Business, the exclusive provider", "Food and drink through Sodexo Live, the exclusive caterer", "FedEx Office business centers for printing, signs and shipping", "Any power beyond a standard outlet, extension cords included, ordered from the show's electrical contractor"],
      note: "Each event gets a convention services manager from the LVCVA.",
      src: ["https://www.vegasmeansbusiness.com/meeting-facilities/convention-and-conference-facilities/las-vegas-convention-center/"] },
    mccormick: { name: "McCormick Place", runs: "The Metropolitan Pier and Exposition Authority (MPEA)", page: "https://www.mccormickplace.com/exhibitors/",
      own: ["Internet and phone from McCormick Place Technology Services, the exclusive provider", "Food and drink through OVG Hospitality", "Union trades hired by the show's contractor: carpenters, electricians, plumbers and others"],
      note: "McCormick Place says the show organizer and its general service contractor are the first places to ask about a specific show.",
      src: ["https://www.mccormickplace.com/exhibitors/", "https://www.mccormickplace.com/exhibitors/first-time-exhibitor/", "https://www.mccormickplace.com/media-kit/"] },
    occc: { name: "Orange County Convention Center", runs: "Orange County Government", page: "https://occc.net/exhibitor",
      own: ["Electrical (with 24-hour power), rigging and lighting, water, gas, compressed air and cable TV, all from the center", "Internet and phone through Smart City, the exclusive provider", "Food and drink through Centerplate", "FedEx Office business centers"],
      note: "The center's planning guide gives a discount on utility orders placed 21 days before the first move-in day.",
      src: ["https://occc.net/exhibitor", "https://www.occc.net/Portals/0/Library/docs/Orange%20County%20Convention%20Center%20-%20Event%20Planning%20Guide.pdf"] }
  };
  var steps = [
    [180, "Start planning between 180 and 45 days before move-in: budget, booth design, travel and goals."],
    [90, "Order booth services from the official contractor before its discount deadline. The kit has the real date; ordering about three months out is safe."],
    [60, "Confirm your inbound and outbound carrier, shipping dates and addresses."],
    [30, "The advance warehouse starts taking freight, up to 30 days before move-in. Shipping there means your crates are in your booth when you arrive."],
    [0, "Move-in. Freight shipped direct must arrive during move-in hours. Check your booth before the show opens."]
  ];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var show = document.getElementById("plan-date"), movein = document.getElementById("lx-movein"), venue = document.getElementById("lx-venue");
  var time = document.getElementById("lx-time"), card = document.getElementById("lx-venue-card");
  function fmt(d) { return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }); }
  function render() {
    var base = movein.value || (show && show.value);
    var out = "<strong>Deadline timeline</strong><ul class=\"lx-time\">";
    steps.forEach(function (s) {
      var when = "";
      if (base) { var d = new Date(base + "T12:00:00"); d.setDate(d.getDate() - s[0]); when = "<strong>" + fmt(d) + ":</strong> "; }
      else when = "<strong>" + (s[0] ? s[0] + " days before move-in" : "Move-in") + ":</strong> ";
      out += "<li>" + when + esc(s[1]) + "</li>";
    });
    out += "<li><strong>After the show:</strong> fill in the outbound paperwork (the material handling agreement) before you leave, and send your follow-up to leads.</li></ul>";
    out += "<small>From Freeman's exhibitor planning guide. Your show's exhibitor kit has its own dates, and they win.</small>";
    time.innerHTML = base ? out : "Add your show date above, or a move-in day, to see the dates. " + out;
    var v = V[venue.value];
    if (!venue.value) { card.innerHTML = "Pick a venue to see who runs it and which services it controls."; return; }
    if (!v) { card.innerHTML = "Look up the venue's own exhibitor page for who runs it and which services it controls (often power, internet and food). The show's exhibitor kit names the official contractor for everything else."; return; }
    card.innerHTML = "<strong>" + esc(v.name) + "</strong><br>Run by " + esc(v.runs) + ". <a href=\"" + v.page + "\" rel=\"noopener\">Exhibitor page</a>" +
      "<p>Ordered through the venue or its partners:</p><ul>" + v.own.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      "<p>" + esc(v.note) + " Booth furniture, carpet, labor and material handling come from the show's official contractor, named in your exhibitor kit.</p>" +
      "<small>Sources: " + v.src.map(function (u, i) { return "<a href=\"" + u + "\" rel=\"noopener\">" + (i + 1) + "</a>"; }).join(", ") + ". Checked Dec 2026; check with the show's exhibitor kit too.</small>";
  }
  [movein, venue].forEach(function (el) { el.addEventListener("input", render); el.addEventListener("change", render); });
  if (show) { show.addEventListener("input", render); show.addEventListener("change", render); }
  render();
})();
</script>

## Who runs what at a trade show

Three groups split the work, and knowing which is which saves you calls:

- **The show organizer** rents the hall, sells booth space and picks the official contractor. It sends the exhibitor kit (also called the service manual) with every deadline and order form.
- **The official services contractor** (often called the general contractor) handles material handling and sells booth services like furniture, carpet, signs, labor and cleaning. Freeman and GES are two names you'll often see. Your kit names the one for your show.
- **The venue** usually controls its own utilities and food. Power, internet, water and catering often have to be ordered from the venue or its exclusive partner, as the venue card above shows.

## Shipping and material handling

You can ship to the **advance warehouse**, which takes freight up to about a month before move-in and delivers it to your booth, or **direct to the show site** during move-in hours. Either way, the official contractor unloads your freight, brings it to your booth, stores your empty crates during the show and loads them back out. That's material handling, or drayage. It's [billed by weight](https://insights.ges.com/us-exhibitor-roadmap/trade-show-freight-shipping-material-handling), so light displays and consolidated shipments cost less. Before you leave, fill in the outbound paperwork, or your freight can't ship home. Read [Freeman's exhibitor guide](https://www.freeman.com/exhibitor-guide/) for the full walkthrough.

## Labor and setup

Many big halls use union trades for carpentry, electrical, rigging and freight. Whether you may set up your own booth, and how much of it, depends on the venue and the show, so check the kit's labor rules before you plan a do-it-yourself setup. If you hire your own installation and dismantle company, the show usually needs it registered as an exhibitor-appointed contractor first.

## Who can help

- **The official contractor:** booth rental, furniture, carpet, signs, labor and material handling.
- **A trade show freight carrier:** shipping to the advance warehouse or the show and back.
- **An installation and dismantle company:** for a custom booth, if the show allows outside contractors.
- **The venue's print center:** several big venues have a FedEx Office on site for last-minute signs and shipping.
- **The show's housing block:** hotel rooms near the venue, listed in the kit.
- **Lead retrieval:** badge scanners or apps, sold by the show.
- **Giveaways and staff gear:** Happy Club makes [custom hats](/products/custom-hats/), [tote bags](/products/custom-tote-bags/), [socks](/products/custom-socks/) and [blankets](/products/custom-blankets/) with your logo.

## How to use the checklist

Start with the signage, because it's what people see first and often what takes longest to make. Then sort out giveaways and lead capture, and pack the booth kit last. The countdown tells you how much time you have, so you can see early when something needs to be ordered.

## Signage that works from the aisle

People decide in a few seconds whether to stop. Put your name and one plain line about what you do at eye level, on the banner stand or the backdrop. A table cover with your logo makes even a plain table look like yours. Keep the words few and the letters big.

## Giveaways people keep

A giveaway that goes home and gets used keeps your name in front of people after the show. Tote bags, hats and socks all travel well. Read [trade show giveaways people keep](/guides/trade-show-giveaways-people-keep/) for ideas, see your logo on them with the [logo mockup generator](/tools/logo-mockup-generator/), and work out how many with the [swag quantity calculator](/tools/swag-quantity-calculator/).

## Ready to order

Happy Club makes [custom hats](/products/custom-hats/), [tote bags](/products/custom-tote-bags/), [socks](/products/custom-socks/) and [blankets](/products/custom-blankets/) with your logo. [Sign up](/signup/) and tell us your show date up front, so we can plan around it.
