---
title: "Free Logo Mockup Generator for Merch"
heading: "Logo mockup generator"
description: "A free logo mockup generator: upload your logo and see it on a cap, a tote bag, a sock and a blanket in seconds. Runs in your browser, no sign-up."
date: 2026-12-20
keyword: "logo mockup generator"
lede: "Upload your logo and see it on a cap, a tote, a sock and a blanket. Nothing leaves your browser."
faq:
  - q: "Is the logo mockup generator free?"
    a: "Yes. There's no sign-up, and you can download each mockup as an image."
  - q: "Is my logo uploaded anywhere?"
    a: "No. The mockups are drawn in your browser, and your logo never leaves your device."
  - q: "Is this what my finished product will look like?"
    a: "It's a quick sketch to compare products and colors. Before anything is made, we send a proof that shows your logo's real size, placement and colors on the product you pick."
---

This free logo mockup generator shows your logo on a cap, a tote bag, a sock and a blanket in a few seconds. Pick a file, change the product color and the logo size, and download any mockup as an image to share with your team. The mockups are drawn in your browser, so your logo never leaves your device.

<style>.mock-controls{display:grid;gap:.75rem;max-width:32rem;margin:1rem 0}.mock-controls input[type=range]{padding:0}.mock-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:1rem;margin:1rem 0 2rem}.mock-grid figure{margin:0;padding:.75rem;border-radius:.6rem;background:rgba(148,163,184,.15);text-align:center}.mock-grid svg{width:100%;height:auto}.mock-grid button{margin-top:.5rem;font:inherit;padding:.4rem .8rem;border-radius:.4rem;border:1px solid #94a3b8;background:transparent;cursor:pointer}</style>

<form class="mock-controls" onsubmit="return false">
  <label for="mock-file">Your logo (PNG, SVG or JPG)</label>
  <input id="mock-file" type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp">
  <label for="mock-color">Product color</label>
  <select id="mock-color">
    <option value="#1f2937">Black</option>
    <option value="#1e3a5f">Navy</option>
    <option value="#9ca3af">Heather gray</option>
    <option value="#efe6d2" selected>Natural</option>
    <option value="#ffffff">White</option>
    <option value="#b91c1c">Red</option>
    <option value="#166534">Forest green</option>
  </select>
  <label for="mock-size">Logo size</label>
  <input id="mock-size" type="range" min="20" max="100" value="60">
</form>

<div class="mock-grid">
  <figure>
    <svg id="mock-cap" viewBox="0 0 300 220" role="img" aria-label="Cap mockup">
      <path class="fill" d="M40 150 C40 70 100 30 150 30 C200 30 260 70 260 150 Z" stroke="#00000033" stroke-width="2"/>
      <path class="fill" d="M30 150 L270 150 C285 150 290 185 255 190 L45 190 C10 185 15 150 30 150 Z" stroke="#00000033" stroke-width="2"/>
      <circle cx="150" cy="34" r="6" class="fill" stroke="#00000033"/>
      <image class="logo" data-cx="150" data-cy="100" data-w="110" preserveAspectRatio="xMidYMid meet"/>
    </svg>
    <figcaption>Cap</figcaption>
    <button type="button" data-download="mock-cap">Download</button>
  </figure>
  <figure>
    <svg id="mock-tote" viewBox="0 0 300 220" role="img" aria-label="Tote bag mockup">
      <path d="M105 70 C105 20 195 20 195 70" fill="none" stroke="#00000055" stroke-width="8"/>
      <rect class="fill" x="70" y="65" width="160" height="145" rx="4" stroke="#00000033" stroke-width="2"/>
      <image class="logo" data-cx="150" data-cy="138" data-w="120" preserveAspectRatio="xMidYMid meet"/>
    </svg>
    <figcaption>Tote bag</figcaption>
    <button type="button" data-download="mock-tote">Download</button>
  </figure>
  <figure>
    <svg id="mock-sock" viewBox="0 0 300 220" role="img" aria-label="Sock mockup">
      <path class="fill" d="M120 10 L185 10 L185 140 C185 150 195 160 215 165 L245 172 C270 178 270 210 245 212 L150 212 C125 212 118 195 120 175 Z" stroke="#00000033" stroke-width="2"/>
      <rect x="120" y="10" width="65" height="18" fill="#00000022"/>
      <image class="logo" data-cx="152" data-cy="80" data-w="55" preserveAspectRatio="xMidYMid meet"/>
    </svg>
    <figcaption>Sock</figcaption>
    <button type="button" data-download="mock-sock">Download</button>
  </figure>
  <figure>
    <svg id="mock-blanket" viewBox="0 0 300 220" role="img" aria-label="Blanket mockup">
      <rect class="fill" x="30" y="25" width="240" height="170" rx="6" stroke="#00000033" stroke-width="2"/>
      <rect x="42" y="37" width="216" height="146" rx="4" fill="none" stroke="#00000022" stroke-width="2" stroke-dasharray="6 4"/>
      <image class="logo" data-cx="150" data-cy="110" data-w="150" preserveAspectRatio="xMidYMid meet"/>
    </svg>
    <figcaption>Blanket</figcaption>
    <button type="button" data-download="mock-blanket">Download</button>
  </figure>
</div>

<script>
(function () {
  var file = document.getElementById("mock-file");
  var color = document.getElementById("mock-color");
  var size = document.getElementById("mock-size");
  var logo = "";
  function draw() {
    var scale = parseFloat(size.value) / 60;
    Array.prototype.forEach.call(document.querySelectorAll(".mock-grid .fill"), function (el) { el.setAttribute("fill", color.value); });
    Array.prototype.forEach.call(document.querySelectorAll(".mock-grid image.logo"), function (img) {
      var w = parseFloat(img.getAttribute("data-w")) * scale;
      img.setAttribute("width", w);
      img.setAttribute("height", w * 0.6);
      img.setAttribute("x", parseFloat(img.getAttribute("data-cx")) - w / 2);
      img.setAttribute("y", parseFloat(img.getAttribute("data-cy")) - w * 0.3);
      if (logo) img.setAttribute("href", logo); else img.removeAttribute("href");
    });
  }
  file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { logo = reader.result; draw(); };
    reader.readAsDataURL(f);
  });
  color.addEventListener("change", draw);
  size.addEventListener("input", draw);
  Array.prototype.forEach.call(document.querySelectorAll("[data-download]"), function (btn) {
    btn.addEventListener("click", function () {
      var svg = document.getElementById(btn.getAttribute("data-download"));
      var xml = new XMLSerializer().serializeToString(svg);
      if (xml.indexOf("xmlns=") < 0) xml = xml.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas");
        c.width = 900; c.height = 660;
        var ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        var a = document.createElement("a");
        a.download = btn.getAttribute("data-download") + ".png";
        a.href = c.toDataURL("image/png");
        a.click();
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    });
  });
  draw();
})();
</script>

## How to get a clean mockup

- **Use a logo with a transparent background,** such as a PNG or SVG, so it sits on the product instead of in a white box.
- **Try a light and a dark product color.** A logo that works on natural canvas may disappear on black.
- **Keep it simple for small spaces.** A sock or the side of a cap suits a simple mark better than a full logo with fine text. Read [how to design a logo for embroidery](/guides/how-to-design-a-logo-for-embroidery/) for tips.

## From mockup to proof

These mockups are quick sketches for comparing products and colors. When you're ready, [sign up](/signup/) and send your logo. We come back with a free quote and a proof that shows your logo's real size, placement and colors on the product you pick. Work out how many you need with the [swag quantity calculator](/tools/swag-quantity-calculator/), and see the styles on [custom hats](/products/custom-hats/), [tote bags](/products/custom-tote-bags/), [socks](/products/custom-socks/) and [blankets](/products/custom-blankets/).
