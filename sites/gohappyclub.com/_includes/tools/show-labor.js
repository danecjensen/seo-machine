  {% include tools/show-cost.js %}
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var usd = function (n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var usd0 = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  var clock = function (h) { h = h % 24; var m = h % 1 ? "30" : "00", x = Math.floor(h); return (x % 12 || 12) + ":" + m + (x < 12 ? " AM" : " PM"); };
  var link = function (url, name) { return '<a href="' + esc(url) + '" rel="noopener">' + esc(name) + "</a>"; };
  var KIT = "your exhibitor kit, the packet of forms and rules the show sends after you book a booth";
  var NEEDS = [["setup", "The booth itself"], ["boxes", "Your boxes"], ["power", "Power"], ["internet", "Internet"], ["sign", "A hanging sign"], ["problem", "A problem at the show"]];
  var TOPIC = { setup: ["setting up and taking down our booth", "Setting up our booth"], boxes: ["getting our boxes to and from our booth", "Moving boxes to our booth"], power: ["power for our booth", "Power for our booth"], internet: ["internet for our booth", "Internet for our booth"], sign: ["hanging a sign above our booth", "Hanging a sign above our booth"], problem: ["a problem with our booth", "A problem with our booth"] };
  var SAY = { yes: "You can", some: "Some of it", crew: "Crew only", none: "Not this size" };
  var DAYS = [["wk", "Weekday"], ["sat", "Saturday"], ["sun", "Sunday"]], BAND = { S: "Regular", O: "Overtime", D: "Double time", "?": "Not published" };
  var ORG = ["Which company is the show's official contractor, and how do we reach them?", "Can you send us the exhibitor kit, or a link to it?", "What are the last days to order help at the lower price?"];
  var hallSel = $("sl-hall"), text = $("sl-text"), to = $("sl-to"), off = {}, need = "setup", asks = [];
  function hall() { return D.halls.filter(function (h) { return h.id === hallSel.value; })[0]; }
  function prices() { return P.halls[hallSel.value] || {}; }
  function size() { return +$("sl-size").value; }
  function the(name) { return (/Place$|^Moscone/.test(name) ? "" : "the ") + name; }
  function tel(p) { return '<a href="tel:+1' + p.replace(/\D/g, "") + '">' + p + "</a>"; }
  function reach(c) {
    var out = [];
    if (c.phone) out.push("Call " + tel(c.phone));
    if (c.email) out.push((out.length ? "or email " : "Email ") + '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>");
    return (out.length ? out.join(" ") + ". " : "") + (c.note ? esc(c.note) : "");
  }

  // Who may do each part of this booth, and why.
  function verdict(h) {
    if (h.diy === "yes") return ["yes", "Yes, your own staff can set up your booth.", ""];
    var l = h.limits, why = [];
    if (l.sqft && size() > l.sqft) why.push("it's bigger than 10 by 10 feet");
    if (l.ten_feet && (size() > 100 || $("sl-ten").value === "yes")) why.push("it's over 10 feet in one direction");
    if (l.minutes && $("sl-time").value === "no") why.push("one person can't finish it in half an hour");
    if (l.no_tools && $("sl-tools").value === "yes") why.push("it needs tools");
    return why.length ? ["crew", "No, you'll need the show's crew.", "That's because " + why.join(" and ") + ". "] : ["yes", "Yes, this one looks small enough to do yourself.", ""];
  }
  function state(h, n) {
    if (n === "setup") return verdict(h)[0];
    if (n === "sign") return size() < 400 ? "none" : "crew";
    return n === "boxes" || n === "internet" ? "some" : "crew";
  }

  // "before 8:00 AM and after 4:30 PM on weekdays, and all weekend", from the hours the show published.
  function when(c, b) {
    var out = [], wk = [], all = function (d) { return c[d].length === 1 && c[d][0][1] === b; };
    c.wk.forEach(function (x, i) {
      var end = (c.wk[i + 1] || [24])[0];
      if (x[1] === b) wk.push(!x[0] ? "before " + clock(end) : end === 24 ? "after " + clock(x[0]) : "from " + clock(x[0]) + " to " + clock(end));
    });
    if (wk.length) out.push(wk.join(" and ") + " on weekdays");
    if (all("sat") && all("sun")) out.push("all weekend");
    else ["sat", "sun"].forEach(function (d) {
      var name = d === "sat" ? "Saturday" : "Sunday";
      if (all(d)) out.push("all day " + name);
      else c[d].forEach(function (x, i) { if (x[1] === b) out.push("on " + name + " from " + clock(x[0]) + " to " + clock((c[d][i + 1] || [24])[0])); });
    });
    return out.join(", and ");
  }
  function spread() { return Object.keys(P.halls).map(function (k) { return (P.halls[k].crew || {}).days; }).filter(Boolean).sort(function (a, b) { return a - b; }); }

  // Each part's answers: what we could find, and what nobody has published.
  function answers(h, n) {
    var p = prices(), a = [], ask = [], x, add = function (q, t) { a.push([q, t]); };
    if (n === "setup") {
      x = p.crew;
      if (x) {
        add("When does it cost more?", "Overtime is " + usd(x.early[1]) + " " + when(x, "O") + "." + (x.early[2] && when(x, "D") ? " Double time is " + usd(x.early[2]) + " " + when(x, "D") + "." : "") + (x.hours_url ? " Hours from " + link(x.hours_url, x.hours_name) + "." : ""));
        add("When do we order?", "At that show, by " + x.by + (x.days ? ", which is " + x.days + " days before opening day" : "") + (x.late ? ". After that the same hour goes up to " + usd(x.late[0]) + (x.site ? ", and to " + usd(x.site[0]) + " if you order at the show" : "") : "") + ".");
        if (x.min) add("What's the shortest time they charge for?", (x.min === 1 ? "One hour" : "Half an hour") + " for each worker, then " + (x.step === 1 ? "full" : "half") + " hours." + (x.cancel ? " Cancel less than 24 hours ahead, or don't turn up, and you still pay an hour a worker." : ""));
        else ask.push("What is the shortest time you charge a worker for?");
        if (x.also) add("How does that compare?", esc(x.also.text) + " " + link(x.also.url, "See it") + ".");
      } else add("What does a crew cost?", esc(p.nocrew.text) + " See " + link(p.nocrew.url, p.nocrew.show) + ".");
      if (p.run) add("Do we have to be there?", esc(p.run));
      else ask.push("Do we have to be there while the crew works, or can you run the job for us? What does that add?");
      add("Who takes it down?", "The same crew, on a separate time slot that you order with the first one. Shows often close in the late afternoon, so taking down can fall in the overtime hours.");
      add("Who counts as our own staff?", "People on your payroll" + (h.id === "chicago" ? " full time for at least six months. The hall can ask for a W-2 or pay stub, and you get 24 hours to show it." : " full time. Friends, family and day workers usually don't count, so bring ID or a pay stub."));
      if (!x) ask.unshift("What does a crew member cost per hour, and when does the price go up?");
      ask.unshift("How many workers and hours do you think our booth will take?");
      ask.push("Do the business owner and part-time staff count as our own staff?");
    } else if (n === "boxes") {
      x = p.boxes;
      add("Can we carry our own in?", esc(h.carry) + (x.free && h.id !== "philadelphia" ? " " + esc(x.free) : ""));
      if (x.ware) {
        add("Is there a smallest charge?", (x.min ? "Yes. They bill at least " + x.min + " pounds" + (x.full ? ", and round up to the next 100" : "") + "." : x.full ? "They bill by the full 100 pounds, so 120 pounds costs the same as 200." : x.small ? "" : "That page doesn't give one.") + (x.small ? " " + esc(x.small) : ""));
        if (!x.min) ask.push("What is the smallest charge for moving our boxes?");
        add("Ship early, or straight to the show?", x.ware === x.direct ? "The price was the same. Shipping early to the contractor's warehouse means your boxes are stored and brought to your booth for you." : x.ware < x.direct ? "Early was cheaper, by " + usd(x.direct - x.ware) + " for 100 pounds. The contractor stores your boxes and brings them to your booth." : "Straight to the show was cheaper, by " + usd(x.ware - x.direct) + " for 100 pounds. Shipping early costs more because the contractor stores your boxes first.");
        if (x.late) add("What if they're late?", esc(x.late));
        if (x.also) add("How does that compare?", esc(x.also));
      }
      add("Where do the empty boxes go?", "The crew takes them away, stores them and brings them back after the show. That's in the price" + (x.ware ? "." : " when the contractor moves your boxes."));
      add("How do they get home?", "Fill in the contractor's outbound form at its service desk once you're packed, even if you've booked your own carrier.");
      ask.push("What address and dates go on our labels?");
    } else if (n === "power") {
      x = p.outlet;
      add("What can one small outlet run?", "Up to 500 watts. Houston's hall counts a laptop as 300 to 500 watts and a flat screen as 250 to 500, so a laptop and a screen may need the next size up. " + link(P.halls.houston.outlet.url, "See its list") + ".");
      if (x.spot) add("Where will it be?", esc(x.spot)); else ask.push("Where in the booth will the outlet be, and what does it cost to move it?");
      if (x.night) add("Does it stay on overnight?", esc(x.night)); else ask.push("Does the power stay on overnight?");
      if (x.cord) add("What cords can we bring?", esc(x.cord));
      if (!x.cord || !/^Yes/.test(x.cord)) ask.push("What kind of extension cord or power strip can we bring?");
      if (x.own) add("Can we plug in our own things?", esc(x.own)); else if (!/^Yes/.test(x.cord || "")) ask.push("Can we plug in our own laptop, lamps and screen?");
      if (x.faq) add("Where are those answers from?", link(x.faq.url, "The power page for " + x.faq.name) + ".");
      if (!x.early) ask.unshift("What does one small outlet cost if we order early?");
    } else if (n === "internet") {
      x = p.net;
      if (x.free) add("Is the free wifi good enough?", esc(x.free)); else ask.push("Does the free wifi reach our booth?");
      if (x.pay) add("Can we take card payments on it?", esc(x.pay)); else ask.push("Which of your connections can we take card payments on?");
      add("Can we use our phone's hotspot?", "The FCC says no hall may " + link(P.fcc, "block your hotspot on purpose") + "." + (x.hotspot ? " " + esc(x.hotspot) : ""));
      if (x.router) add("Can we bring a router?", esc(x.router));
      if (x.more) add("What about more devices?", esc(x.more));
      add("Who do we call if it stops?", h.internet.phone ? esc(h.internet.name) + ", " + tel(h.internet.phone) + "." : "The company named in your exhibitor kit.");
    } else if (n === "sign") {
      x = p.sign;
      add("Can we have one?", "Usually only over a booth of 20 by 20 feet or more with aisles on three or four sides. That was the rule at " + P.sign_rules.map(function (r) { return link(r.url, r.name); }).join(" and ") + ".");
      add("How high?", "The top of the sign was limited to " + P.sign_rules.map(function (r) { return r.top; }).join(" feet at the first and ") + " at the second. Your show sets its own.");
      if (x && x.by) add("When do we order?", esc(x.by)); else ask.push("What is the last day to order it and send you our sign?");
      if (!x) ask.unshift("What does it cost to put a sign up and take it down?");
      ask.push("Does our booth qualify for a hanging sign, and how high can it go?", "How heavy can it be, and what drawings do you need?");
    } else {
      add("A worker says we can't do this.", "Don't argue with them. Go to the contractor's service desk or the organizer's office and show them the rule. Here it is for this hall: " + link(h.sources[0].url, h.sources[0].name) + ".");
      if (p.crew) add("We need help right now.", "You can order a crew at the service desk. It costs the most that way: " + usd((p.crew.site || p.crew.late || p.crew.early)[0]) + " a worker for a regular hour at " + link(p.crew.url, p.crew.show) + ".");
      add("We don't agree with a charge.", "Sort it out at the service desk before the show closes. " + P.terms.map(function (t) { return link(t.url, t.name); }).join(" and ") + " both say to raise it before then, and Fern won't change a bill afterwards.");
      add("Should we tip the crew?", "No. " + link("https://techexpo.scte.org/wp-content/uploads/2026/03/Labor-Jurisdictions-Freeman-SCTE-Techexpo26.pdf", "Contractors ban it") + " and ask you to report anyone who wants a tip.");
      ask.push("Our boxes haven't arrived. Can you check where they are?", "A worker told us we can't do part of our booth ourselves. Can you show us the rule?", "We don't agree with a charge. Who can go over it with us before we leave?");
    }
    if (n !== "problem") ask.push("Can you send us your price list for our show, with the last day for the lower price?");
    return { a: a, ask: ask };
  }
  // The one big figure for a part: [amount, what it buys, source].
  function figure(h, n) {
    var p = prices(), x;
    if (n === "setup") return (x = p.crew) ? [usd(x.early[0]), "for each crew member, each hour, " + when(x, "S") + ", ordered early", x] : null;
    if (n === "boxes") return (x = p.boxes).ware ? [usd(Math.min(x.ware, x.direct)), "for each 100 pounds the crew moves" + (x.ware < x.direct ? ", sent early to the warehouse" : x.ware > x.direct ? ", sent straight to the show" : ""), x] : ["$0", "if your boxes go straight to the show", x];
    if (n === "power") return (x = p.outlet) ? [usd(x.early || x.site), "for one small outlet, for the whole show" + (x.early ? (x.late ? ". " + usd(x.late) + " if you order late" : "") : ", after the cut-off for the lower price") + (x.cutoff ? ". Order at least " + x.cutoff : ""), x] : null;
    if (n === "internet") return (x = p.net) ? [usd(x.early), "for " + x.what + (x.late ? ". " + usd(x.late) + " if you order late" : "") + (x.cutoff ? ". Order at least " + x.cutoff : ""), x] : null;
    if (n === "sign") return (x = p.sign) ? [(x.from ? "From " : "") + usd(x.price), x.per + (x.late ? ". " + usd(x.late) + " if you order late" : ""), x] : null;
  }
  // A few words of price for the parts list.
  function tag(h, n) { var f = figure(h, n); return !f ? "No public price" : f[0] + { setup: " a worker, each hour", boxes: f[0] === "$0" ? " straight to the show" : " for 100 pounds", power: " for one outlet", internet: " for a paid line", sign: (/^an hour/.test(f[1]) ? " an hour" : "") + " to hang it" }[n]; }
  function headline(h, n) {
    if (n === "setup") { var v = verdict(h); return [v[1], v[2] + h.rule]; }
    if (n === "boxes") return ["You can carry in the small stuff. The crew moves the rest.", "Shows call this \"material handling\" or \"drayage\". It's charged by weight, on top of what you pay to ship."];
    if (n === "power") return ["Order it, and the crew runs it to your booth.", (h.power.phone ? "Buy it from " + (/^(Convention|Javits|Orange|Pennsylvania)/.test(h.power.name) ? "the " : "") + h.power.name + "." : "The show picks the company that sells it. It's named in your exhibitor kit.") + (h.power.note && h.power.phone ? " " + h.power.note : "")];
    if (n === "internet") return ["Use your phone's hotspot, or buy a line.", "A paid line is the safe choice if your booth can't work without it. A full hall can slow a phone down."];
    if (n === "sign") return [size() < 400 ? "Most shows don't allow one over a booth this size." : "The crew hangs it for you.", h.sign || "You can't hang a sign from the ceiling yourself."];
    return ["Go to the contractor's service desk.", "It's on the show floor, and it can sort out most things while you're still there."];
  }

  // The booth, drawn for its size. Each part is colored by who may do it.
  function draw(h) {
    var big = size() === 400, W = size() === 100 ? 10 : 20, L = big ? 20 : 10, k = size() === 100 ? 13.5 : big ? 8.8 : 10.6, c = k * .866, s = k * .5;
    var ox = big ? 214 : size() === 100 ? 222 : 172, oy = big ? 186 : size() === 100 ? 160 : 142;
    var pt = function (x, y, z) { return (ox + (x - y) * c).toFixed(1) + "," + (oy + (x + y) * s - (z || 0) * k).toFixed(1); };
    var poly = function (pts, fill, extra) { return '<polygon class="ln" points="' + pts.join(" ") + '" fill="' + fill + '"' + (extra || "") + "/>"; };
    var tone = { yes: ["#00d67a", "#00b868", "#5ce8ab"], some: ["#ffdc00", "#e3c300", "#ffe95c"], crew: ["#ff6620", "#e04f0c", "#ff8f5c"], none: ["#fff", "#fff", "#fff"] };
    var box = function (x, y, z, w, d, t, col, extra) {
      return poly([pt(x, y + d, z), pt(x + w, y + d, z), pt(x + w, y + d, z + t), pt(x, y + d, z + t)], col[0], extra) + poly([pt(x + w, y, z), pt(x + w, y + d, z), pt(x + w, y + d, z + t), pt(x + w, y, z + t)], col[1], extra) + poly([pt(x, y, z + t), pt(x + w, y, z + t), pt(x + w, y + d, z + t), pt(x, y + d, z + t)], col[2], extra);
    };
    var col = function (n) { return tone[state(h, n)]; };
    var line = function (a, b, w, dash) { return '<line x1="' + a.split(",")[0] + '" y1="' + a.split(",")[1] + '" x2="' + b.split(",")[0] + '" y2="' + b.split(",")[1] + '" stroke="#111" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="4 4"' : "") + "/>"; };
    var badge = function (at, i, n) { var q = at.split(","); return '<circle class="ln" cx="' + q[0] + '" cy="' + q[1] + '" r="13" fill="' + (need === n ? "#111" : "#fff") + '"/><text x="' + q[0] + '" y="' + (+q[1] + 5.5) + '"' + (need === n ? ' style="fill:#fff"' : "") + ">" + i + "</text>"; };
    var g = function (n, body) { return '<g data-need="' + n + '"' + (need === n ? ' class="on"' : "") + ">" + body + "</g>"; };
    var grid = "", i;
    for (i = 5; i < W; i += 5) grid += line(pt(i, 0), pt(i, L), .6);
    for (i = 5; i < L; i += 5) grid += line(pt(0, i), pt(W, i), .6);
    var wx = big ? 4 : 0, wy = big ? 6 : 0, ww = big ? 12 : W, tx = W / 2 - 2.5, ty = L - (big ? 7 : 4), none = state(h, "sign") === "none";
    var sz = big ? 14.5 : 9.3, sign = box(W / 2 - 4, wy + 1, sz, 8, 1.2, big ? 3 : 2, col("sign"), none ? ' stroke-dasharray="4 4"' : "") + line(pt(W / 2 - 3, wy + 1.6, sz + (big ? 3 : 2)), pt(W / 2 - 3, wy + 1.6, sz + 5.5), 1.5, none) + line(pt(W / 2 + 3, wy + 1.6, sz + (big ? 3 : 2)), pt(W / 2 + 3, wy + 1.6, sz + 5.5), 1.5, none);
    var wall = box(wx, wy, 0, ww, .6, 8, col("setup"));
    var table = box(tx, ty, 0, 5, 2, 2.6, col("setup"));
    var px = W - (big ? 5 : 1.6), py = wy + 1.2, power = box(px - .7, py - .5, 0, 1.4, .9, 1.4, col("power")) + '<polyline points="' + [pt(px, py + .6, .1), pt(px, ty + 1, .1), pt(tx + 5, ty + 1, .1)].join(" ") + '" fill="none" stroke="#111" stroke-width="4.5"/><polyline points="' + [pt(px, py + .6, .1), pt(px, ty + 1, .1), pt(tx + 5, ty + 1, .1)].join(" ") + '" fill="none" stroke="' + col("power")[0] + '" stroke-width="2"/>';
    var lx = tx + 1.5, ly = ty + .6, lap = box(lx, ly, 2.6, 2, 1, .2, tone.none) + poly([pt(lx, ly, 2.8), pt(lx + 2, ly, 2.8), pt(lx + 2, ly, 4.3), pt(lx, ly, 4.3)], col("internet")[0]);
    var m = pt(lx + 1, ly, 5).split(",").map(Number), arcs = [4, 8, 12].map(function (r) { return '<path d="M' + (m[0] - r) + " " + (m[1] - r * .55) + "a" + r * 1.15 + " " + r * 1.15 + " 0 0 1 " + 2 * r + ' 0" fill="none" stroke="#111" stroke-width="2"/>'; }).join("");
    var bx = -5, by = L - 4, cart = box(bx, by, 0, 3, 3, 2.4, col("boxes")) + box(bx + .3, by + .3, 2.4, 2.3, 2.3, 1.9, col("boxes")) + line(pt(bx + 1.5, by + 3, 0), pt(bx + 1.5, by + 3, 2.4), 1.5);
    var fx = tx + 7.3 > W - .5 ? W - 1.2 : tx + 7.3, f = pt(fx, ty + 2.2, 0).split(",").map(Number), man = '<path class="ln" fill="#b8a9d9" d="M' + (f[0] - k * .75) + " " + f[1] + "v" + -k * 3.6 + "a" + k * .75 + " " + k * .9 + " 0 0 1 " + k * 1.5 + " 0v" + k * 3.6 + 'z"/><circle class="ln" fill="#fff" cx="' + f[0] + '" cy="' + (f[1] - k * 5.1) + '" r="' + k * .62 + '"/>';
    var b = function (x, y, z, dx, dy) { var q = pt(x, y, z).split(",").map(Number); return (q[0] + (dx || 0)) + "," + (q[1] + (dy || 0)); };
    $("sl-pic").innerHTML = '<svg viewBox="0 0 400 ' + (big ? 372 : size() === 100 ? 308 : 312) + '" aria-hidden="true" focusable="false">' +
      '<rect width="400" height="380" fill="#d4ffff"/>' + poly([pt(0, 0), pt(W, 0), pt(W, L), pt(0, L)], "#fff") + grid +
      g("setup", wall) + g("power", power) + g("setup", table) + g("internet", lap + arcs) + man + g("boxes", cart) + g("sign", sign) +
      g("setup", badge(b(wx + ww * .25, wy + .6, 5), 1, "setup")) + g("boxes", badge(b(bx + 1.5, by + 1.5, 4.3, 0, -8), 2, "boxes")) + g("power", badge(b(px, py, 1.4, 12, -12), 3, "power")) + g("internet", badge(b(lx + 1, ly, 5, 24, -6), 4, "internet")) + g("sign", badge(b(W / 2 + 4, wy + 1, sz + 1.5, 18, 0), 5, "sign")) + "</svg>";
  }

  function contractorCard(what) {
    return card("The show's main contractor", what + " The organizer picks this company for each show. Its name and order forms are in " + KIT + ". Shows often use one of these: " +
      D.contractors.map(function (c) { return link(c.url, c.name) + " " + tel(c.phone); }).join(", ") + ".") +
      card("Don't know who the contractor is?", "Ask the show organizer, the people you booked your booth with. Choose \"The show organizer\" under \"Who are you asking?\" below and the message is written for you.");
  }
  function card(title, body) { return "<li><strong>" + esc(title) + "</strong><br>" + body + "</li>"; }
  function callList(h) {
    var n = need, list = "", tos = [["contractor", "The show's main contractor"]];
    if (n === "setup") {
      list = contractorCard("Call them first to book a crew.");
      if (!(h && h.no_outside)) {
        list += card("A setup company you hire yourself", "They send a crew and a manager who run the job for you. Each of these says it works across the country: " + D.companies.map(function (c) { return link(c.url, c.name) + " " + tel(c.phone); }).join(", ") +
          ". The " + link("https://eaca.com/join/member-companies/", "setup companies' trade group") + " lists more by city. They don't publish prices, so ask for a full quote. You fill in the show's form and they supply the insurance papers, often weeks ahead: " +
          P.outside_rules.map(function (r) { return link(r.url, r.name) + " wanted them " + Math.round((new Date(r.open) - new Date(r.date)) / 864e5) + " days before it opened"; }).join(", ") + ".");
        tos.push(["company", "A setup company"]);
      }
      if (h && h.crew.length) list += card("The unions whose members do the work", h.crew.map(function (c) { return (c.url ? link(c.url, c.who) : esc(c.who)) + " (" + esc(c.does) + ")" + (c.phone ? " " + tel(c.phone) : ""); }).join(", ") +
        ". You normally don't book a crew from a union. The contractor or setup company does that. Call the union office with questions about who does which job.");
    } else if (n === "power" || n === "internet") {
      var p = h && h[n];
      if (p) list = card(p.name, reach(p) || "");
      if (p && p.phone) tos = [["provider", p.name]]; else list += contractorCard("They can tell you who sells it.");
    } else if (n === "sign" && h && h.sign_hall) tos = [["hall", h.desk.name]];
    else list = contractorCard({ boxes: "They unload trucks, bring boxes to your booth and store the empty ones.", sign: "Ask them about the price and the last day to order.", problem: "Find their service desk on the show floor, or call." }[n]);
    if (h && h.desk && !((n === "power" || n === "internet") && h[n].phone === h.desk.phone)) list += card(h.desk.name, "Good for questions about the building and its rules. " + reach(h.desk));
    var s = h ? h.sources.slice() : [];
    s.push({ name: "ESCA guide to labor rules at US halls", url: D.esca });
    $("sl-call").innerHTML = '<h2>Who to call</h2><ol class="people">' + list + "</ol><small>Rules and contacts checked " + esc(D.checked) + ": " + s.map(function (x) { return link(x.url, x.name); }).join(", ") + ". Your show can have its own rules, and those win.</small>";
    tos.push(["organizer", "The show organizer"]);
    var keep = to.value;
    to.innerHTML = tos.map(function (t) { return '<option value="' + t[0] + '">' + esc(t[1]) + "</option>"; }).join("");
    if (tos.some(function (t) { return t[0] === keep; })) to.value = keep;
  }

  function render() {
    var h = hall(), other = hallSel.value === "other", open = h && h.diy !== "closed", ask = open && h.diy === "limit";
    $("sl-more").hidden = !(ask && (h.limits.ten_feet || h.limits.minutes || h.limits.no_tools));
    if (ask) Array.prototype.forEach.call(document.querySelectorAll("#sl-more [data-ask]"), function (el) { el.hidden = !h.limits[el.getAttribute("data-ask")]; });
    $("sl-stage").hidden = $("sl-cost").hidden = $("sl-comp").hidden = !open;
    $("sl-call").hidden = $("sl-msg").hidden = !(h || other);
    if (!h && !other) return;
    if (!open) {
      need = "setup";
      $("sl-head").innerHTML = '<p class="big">' + (h ? "This hall is closed until 2029." : "It depends on the hall.") + "</p><p>" + esc(h ? h.rule : "At many halls your own full-time staff can set up your booth. Some halls only allow it for a small display that needs no tools. The contractors' trade group lists the rule for most big US halls, linked below.") + "</p>" + (h ? "<p>" + esc(h.carry) + "</p>" : "");
      callList(h); questions(); return;
    }
    $("sl-head").innerHTML = '<p class="big">Your booth at ' + esc(the(h.hall)) + "</p>";
    draw(h);
    $("sl-parts").innerHTML = NEEDS.map(function (n, i) { var st = n[0] === "problem" ? "" : state(h, n[0]); return '<label><input type="radio" name="sl-need" value="' + n[0] + '"' + (need === n[0] ? " checked" : "") + "><b>" + (i < 5 ? i + 1 : "!") + "</b><span>" + n[1] + (i < 5 ? "<small>" + tag(h, n[0]) + "</small>" : "") + "</span>" + (st ? '<em class="s-' + st + '">' + SAY[st] + "</em>" : "<em>Get help</em>") + "</label>"; }).join("");
    part(h); cost(); compare();
  }
  function part(h) {
    var w = headline(h, need), f = figure(h, need), r = answers(h, need);
    asks = r.ask;
    $("sl-ans").innerHTML = '<p class="big">' + esc(w[0]) + "</p><p>" + esc(w[1]) + "</p>" +
      (f ? '<p><strong class="fig">' + f[0] + "</strong>" + esc(f[1]) + ".<br><span class=\"sl-note\">From " + link(f[2].url, f[2].show) + ". Checked " + esc(P.checked) + ". Your show sets its own price.</span></p>" : "") +
      "<dl>" + r.a.map(function (x) { return "<div><dt>" + esc(x[0]) + "</dt><dd>" + x[1] + "</dd></div>"; }).join("") + "</dl>";
    callList(h); questions();
  }

  // What the whole plan comes to, at the prices that show published.
  function fillTimes() {
    var d = DAYS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join(""), t = "", n = "", i;
    for (i = 7; i <= 21; i += .5) t += '<option value="' + i + '">' + clock(i).replace(":00", "") + "</option>";
    for (i = .5; i <= 8; i += .5) n += '<option value="' + i + '">' + i + "</option>";
    $("sl-day").innerHTML = $("sl-day2").innerHTML = d; $("sl-start").innerHTML = $("sl-start2").innerHTML = t; $("sl-len").innerHTML = $("sl-len2").innerHTML = n;
    $("sl-start").value = "8"; $("sl-start2").value = "17"; $("sl-len").value = "2"; $("sl-len2").value = "1";
  }
  function plan(tier) {
    var p = prices(), c = p.crew, men = +$("sl-men").value, lb = Math.max(0, +$("sl-lb").value || 0), plugs = +$("sl-plugs").value, o = p.outlet, b = p.boxes, out = {};
    var rates = c && (c[tier] || c.early), job = function (d, s, l) { var v = workerCost(c, rates, $(d).value, +$(s).value, +$(l).value); return v === null ? null : v * men; };
    out.up = !men ? 0 : c ? job("sl-day", "sl-start", "sl-len") : null;
    out.down = !men ? 0 : c ? job("sl-day2", "sl-start2", "sl-len2") : null;
    out.boxes = b.ware ? boxCost(b, Math.min(b.ware, b.direct), lb) : 0;
    out.plugs = plugs * (o[tier] || o.early || o.site);
    out.sum = (out.up || 0) + (out.down || 0) + out.boxes + out.plugs;
    return out;
  }
  function week(c) {
    var lo = 6, span = 18, pos = function (x) { return (Math.max(lo, Math.min(24, x)) - lo) / span * 100; };
    var mark = function (day, d, s, l, cls) { return $(d).value === day ? '<u class="' + cls + '" style="left:' + pos(+$(s).value) + "%;width:" + (pos(+$(s).value + +$(l).value) - pos(+$(s).value)) + '%"></u>' : ""; };
    $("sl-week").innerHTML = '<div class="sl-week"><div aria-hidden="true">' + DAYS.map(function (d) {
      return '<div class="wk"><span>' + d[1] + '</span><div class="sl-bar" data-day="' + d[0] + '">' + c[d[0]].map(function (x, i) {
        var end = (c[d[0]][i + 1] || [24])[0];
        return end <= lo ? "" : '<i class="b-' + (x[1] === "?" ? "q" : x[1]) + '" style="left:' + pos(x[0]) + "%;width:" + (pos(end) - pos(x[0])) + '%" title="' + BAND[x[1]] + '">' + (pos(end) - pos(x[0]) < 14 ? "" : x[1] === "?" ? "?" : usd0(c.early[TIER[x[1]]])) + "</i>";
      }).join("") + mark(d[0], "sl-day", "sl-start", "sl-len", "up") + mark(d[0], "sl-day2", "sl-start2", "sl-len2", "down") + "</div></div>";
    }).join("") + '<div class="ax"><span></span><div><span>6 AM</span><span>Noon</span><span>6 PM</span><span>Midnight</span></div></div></div>' +
      '<ul class="sl-key" style="border:0;padding:.5rem 0 0">' + ["S", "O", "D", "?"].filter(function (b) { return DAYS.some(function (d) { return c[d[0]].some(function (x) { return x[1] === b; }); }); }).map(function (b) { return '<li><span class="sw b-' + (b === "?" ? "q" : b) + '"></span>' + BAND[b] + (b === "?" ? "" : ", " + usd(c.early[TIER[b]]) + " an hour") + "</li>"; }).join("") + '<li><span class="sw" style="background:#111;height:.5rem"></span>Setting up</li><li><span class="sw" style="background:repeating-linear-gradient(90deg,#111 0 3px,#fff 3px 6px);height:.5rem"></span>Taking down</li></ul></div>';
  }
  function cost() {
    var h = hall(), p = prices(), c = p.crew, e = plan("early"), l = plan("late"), men = +$("sl-men").value, lb = Math.max(0, +$("sl-lb").value || 0), plugs = +$("sl-plugs").value, hrs = function (id) { var v = $(id).value; return v + (v === "1" ? " hour" : " hours"); };
    $("sl-crew-in").hidden = !c;
    $("sl-cost-p").innerHTML = (c ? "The same job costs more on an evening or a weekend. Move the times and watch the price. " : "") + "These hours and weights are only a starting point, so change them to match yours.";
    if (c) week(c);
    var row = function (name, note, v) { return "<tr><th scope=\"row\"><strong>" + name + "</strong><br><span class=\"sl-note\">" + note + "</span></th><td>" + (v === null ? "No public price" : usd(v)) + "</td></tr>"; };
    var day = function (id, s, n) { return (men || "No") + (men === 1 ? " worker" : " workers") + ", " + hrs(n) + ", " + $(id).options[$(id).selectedIndex].text.replace("W", "w") + " from " + clock(+$(s).value); };
    var rows = "", used = [];
    if (men) { rows += c ? row("Setting up", day("sl-day", "sl-start", "sl-len"), e.up) + row("Taking down", day("sl-day2", "sl-start2", "sl-len2"), e.down) : row("Crew", "Ask the contractor for this one", null); if (c) used.push(c); }
    if (lb) { var b = p.boxes, w = b.ware ? Math.round(boxCost(b, 100, lb)) : lb; rows += row("Moving boxes", b.ware ? lb + " pounds" + (w > lb ? ", billed as " + w : "") + (b.ware === b.direct ? "" : b.ware < b.direct ? ", sent early to the warehouse" : ", sent straight to the show") : lb + " pounds, sent straight to the show", e.boxes); used.push(b); }
    if (plugs) { rows += row(plugs + (plugs === 1 ? " small outlet" : " small outlets"), p.outlet.early ? "Ordered early" : "The price after the cut-off. We couldn't see the earlier one", e.plugs); used.push(p.outlet); }
    var gap = men && (e.up === null || e.down === null);
    var late = (men && c && c.late ? ["crew"] : []).concat(plugs && p.outlet.early && p.outlet.late ? ["power"] : []);
    $("sl-bill").innerHTML = '<table class="sl-bill"><tbody>' + (rows || "<tr><td>Nothing to add up yet.</td></tr>") + (rows ? "<tr><th scope=\"row\">" + (gap ? "Total without the crew" : "Total, ordered early") + "</th><td>" + usd(e.sum) + "</td></tr>" : "") + "</table>" +
      (l.sum > e.sum && !gap ? "<p><strong>Order the " + late.join(" and the ") + " late and this plan is " + usd(l.sum) + ".</strong> That's " + usd(l.sum - e.sum) + " more for the same thing." + (men && !c.late ? " We couldn't see what that show charged for a late crew." : "") + "</p>" : "") +
      (men && !gap && verdict(h)[0] === "yes" ? "<p>Your own staff can set this one up. Doing that takes off the " + usd(e.up + e.down) + " for the crew.</p>" : "") +
      (used.length ? '<p class="sl-note">Before tax, at prices from ' + used.filter(function (x, i) { return used.map(function (u) { return u.show; }).indexOf(x.show) === i; }).map(function (x) { return link(x.url, x.show); }).join(", ") + ". Checked " + esc(P.checked) + ". Your show sets its own, and this leaves out internet, furniture and shipping.</p>" : "");
    due();
  }
  function due() {
    var v = $("sl-open").value, s = spread(), t = "Across " + s.length + " shows we checked, the lower price ended " + s[0] + " to " + s[s.length - 1] + " days before the show opened.";
    if (v) {
      var q = v.split("-"), d = new Date(+q[0], q[1] - 1, +q[2] - s[s.length - 1]), past = d < new Date();
      t = (past ? "The lower price may have ended already, so find the date in your exhibitor kit today. " : "Have your orders in by " + d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) + " to be safe. ") + t + " Your kit has the real date.";
    }
    $("sl-by").textContent = t;
  }

  function compare() {
    var m = document.querySelector("input[name=sl-met]:checked").value, me = hallSel.value;
    var val = function (id) { var p = P.halls[id], x = p[m]; if (!x) return { v: null, show: "" }; var v = m === "crew" ? x.early[0] : m === "boxes" ? (x.ware ? Math.min(x.ware, x.direct) : 0) : x.early || x.site; return { v: v, show: x.show + (m === "boxes" && !x.ware ? ", sent straight to the show" : m === "outlet" && !x.early ? ", ordered late" : "") }; };
    var rows = D.halls.filter(function (h) { return P.halls[h.id]; }).map(function (h) { var x = val(h.id); return { id: h.id, city: h.city, v: x.v, show: x.show }; }).sort(function (a, b) { return (b.v === null ? -1 : b.v) - (a.v === null ? -1 : a.v); });
    var top = rows[0].v;
    $("sl-comp-p").textContent = { crew: "One regular weekday hour, ordered early.", boxes: "The cheaper of sending boxes early or straight to the show.", outlet: "The smallest outlet, 500 watts, for the whole show." }[m] + " Each figure comes from one show, and shows in the same hall can differ a lot, so use this as a guide. Tap a city to switch to it.";
    $("sl-cities").innerHTML = rows.map(function (r) { return '<button type="button" data-city="' + r.id + '"' + (r.id === me ? ' class="me" aria-current="true"' : "") + "><span>" + esc(r.city) + '</span><span class="t">' + (r.v ? '<i style="width:' + (r.v / top * 72).toFixed(1) + '%"></i>' : "") + "<span>" + (r.v === null ? "No public price" : r.v ? usd(r.v) : "Free") + "</span></span><small>" + esc(r.show) + "</small></button>"; }).join("");
  }

  var COMPANY = ["Do you work at this hall, and will you register with the show for us?", "What is the full price to set up and take down our booth, and what could change it?", "Is the local union crew included in that price?", "How many workers and hours do you think our booth will take?", "Who will be our contact at the show, and how do we reach them?"];
  var ELSE = { setup: ["How many workers and hours do you think our booth will take?", "What does a crew member cost per hour, and when does the price go up?", "Which parts can our own staff do? Do the business owner and part-time staff count?", "What is the last day to order at the lower price?"] };
  function current() { return to.value === "organizer" ? ORG : to.value === "company" ? COMPANY : hall() && hall().diy !== "closed" ? asks : ELSE.setup; }
  function questions() {
    $("sl-qs").innerHTML = current().map(function (q, i) { return '<label><input type="checkbox" data-i="' + i + '"' + (off[q] ? "" : " checked") + "><span>" + esc(q) + "</span></label>"; }).join("");
    write();
  }
  function write() {
    var h = hall(), show = $("sl-show").value.trim(), booth = $("sl-booth").value.trim(), co = $("sl-co").value.trim(), list = current().filter(function (q) { return !off[q]; });
    var ft = { 100: "10 by 10 foot", 200: "10 by 20 foot", 400: "20 by 20 foot or bigger" }[size()];
    text.value = "Hi,\n\nWe have a " + ft + " booth" + (booth ? ", number " + booth + "," : "") + " at " + (show || "[name of the show]") + (h && h.diy !== "closed" ? " at " + the(h.hall) : "") + ", and we have a few questions about " + TOPIC[need][0] + ".\n\n" +
      list.map(function (q, i) { return (i + 1) + ". " + q; }).join("\n") + "\n\nThank you,\n" + (co || "[your name and company]");
    $("sl-done").textContent = "";
  }
  function address() { var h = hall(), c = to.value === "provider" ? h[need] : to.value === "hall" ? h.desk : null; return (c && c.email) || ""; }
  function pick(n) {
    need = n; draw(hall()); part(hall());
    var r = document.querySelector('#sl-parts input[value="' + n + '"]'); if (r) r.checked = true;
    var top = $("sl-ans").getBoundingClientRect().top;
    if (top > window.innerHeight - 140) $("sl-ans").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  fillTimes();
  hallSel.addEventListener("change", function () { render(); try { history.replaceState(null, "", hallSel.value ? "#" + hallSel.value : location.pathname); } catch (e) {} });
  // A bigger booth starts at "no" for the half hour, until the visitor answers for themselves.
  var told = false;
  $("sl-time").addEventListener("change", function () { told = true; });
  $("sl-size").addEventListener("change", function () { if (!told) $("sl-time").value = size() > 100 ? "no" : "yes"; });
  ["sl-size", "sl-ten", "sl-time", "sl-tools"].forEach(function (id) { $(id).addEventListener("change", render); });
  $("sl-parts").addEventListener("change", function (e) { pick(e.target.value); });
  $("sl-pic").addEventListener("click", function (e) { var g = e.target.closest("[data-need]"); if (g) pick(g.getAttribute("data-need")); });
  $("sl-cost").addEventListener("input", function (e) { if (e.target.id === "sl-open") due(); else if (e.target.id) cost(); });
  $("sl-week").addEventListener("click", function (e) {
    var b = e.target.closest(".sl-bar"); if (!b) return;
    var r = b.getBoundingClientRect(), t = Math.round((6 + (e.clientX - r.left) / r.width * 18) * 2) / 2;
    $("sl-day").value = b.getAttribute("data-day"); $("sl-start").value = String(Math.max(7, Math.min(21, t))); cost();
  });
  $("sl-comp").addEventListener("change", compare);
  $("sl-cities").addEventListener("click", function (e) { var b = e.target.closest("[data-city]"); if (!b) return; hallSel.value = b.getAttribute("data-city"); hallSel.dispatchEvent(new Event("change")); $("sl").scrollIntoView(); });
  to.addEventListener("change", questions);
  $("sl-qs").addEventListener("change", function (e) { var q = current()[+e.target.getAttribute("data-i")]; if (e.target.checked) delete off[q]; else off[q] = 1; write(); });
  ["sl-co", "sl-show", "sl-booth"].forEach(function (id) { $(id).addEventListener("input", write); });
  $("sl-copy").addEventListener("click", function () {
    var ok = function () { $("sl-done").textContent = "Copied. Paste it into an email or a contact form."; };
    var hand = function () { text.focus(); text.select(); if (document.execCommand("copy")) ok(); else $("sl-done").textContent = "Press and hold the message to copy it."; };
    if (navigator.clipboard) navigator.clipboard.writeText(text.value).then(ok, hand); else hand();
  });
  $("sl-mail").addEventListener("click", function () {
    var show = $("sl-show").value.trim();
    location.href = "mailto:" + address() + "?subject=" + encodeURIComponent(TOPIC[need][1] + (show ? " at " + show : "")) + "&body=" + encodeURIComponent(text.value.replace(/\n/g, "\r\n"));
    $("sl-done").textContent = address() ? "" : "Add their address in your email. You'll find it in your exhibitor kit or on their site.";
  });
  $("sl-print").addEventListener("click", function () { window.print(); });
  function fromHash() { var id = location.hash.slice(1); if (D.halls.some(function (h) { return h.id === id; })) { hallSel.value = id; render(); } }
  window.addEventListener("hashchange", fromHash);
  fromHash();
