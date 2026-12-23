---
title: "Merch Color Checker for Logos and Products"
heading: "Merch color checker"
description: "A free merch color checker: pick your logo color and see how it stands out on black, navy, gray, natural canvas and other product colors, ranked by contrast."
date: 2026-12-23
keyword: "merch color checker"
lede: "Pick your logo color and see which product colors make it stand out, before you ask for a proof."
faq:
  - q: "How do I know if my logo color will show up on a product?"
    a: "Compare how light or dark the two colors are. A light logo on a dark product, or a dark logo on a light one, stands out. The checker on this page measures that difference as a contrast ratio and ranks product colors from best to worst."
  - q: "What contrast ratio is good for merch?"
    a: "There is no rule for logos. As a rule of thumb, this page borrows the guide that web accessibility uses for text: 4.5 to 1 reads clearly, 3 to 1 works for large shapes, and below 3 to 1 is hard to see from a distance."
  - q: "Are the product colors on this page exact?"
    a: "No. Screens show colors differently, and fabric and thread vary. Use the checker to narrow your choice, then check the real colors on your proof."
  - q: "Does the checker send my colors anywhere?"
    a: "No. It runs in your browser, and nothing you pick is sent anywhere."
---

This free merch color checker shows how well your logo color stands out on common product colors, from black and navy to natural canvas. Pick your logo color, and it ranks each product color by contrast and shows a preview of each. It runs in your browser, so nothing you pick is sent anywhere.

<style>.mcc-controls{display:flex;flex-wrap:wrap;gap:1rem 2rem;align-items:end}.mcc-controls input[type=color]{width:4rem;height:2.5rem;padding:0;border:1px solid #cbd5e1;border-radius:.3rem}.mcc-controls input[type=text]{width:7rem;font-family:monospace}.mcc-grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr));gap:.9rem;max-width:48rem}.mcc-grid li{border:1px solid rgba(148,163,184,.5);border-radius:.6rem;overflow:hidden}.mcc-sw{height:5.5rem;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.35rem;letter-spacing:.04em}.mcc-info{padding:.45rem .6rem;font-size:.9rem;line-height:1.35}.mcc-good{font-weight:700}.mcc-note{font-size:.9rem}</style>

<form id="mcc" class="mcc-controls" onsubmit="return false">
  <p><label for="mcc-color">Logo color</label><br><input id="mcc-color" type="color" value="#c8102e"></p>
  <p><label for="mcc-hex">Or type a color code</label><br><input id="mcc-hex" type="text" value="#c8102e" maxlength="7" spellcheck="false" autocomplete="off"></p>
  <p><label for="mcc-word">Preview text</label><br><input id="mcc-word" type="text" value="LOGO" maxlength="10" style="width:8rem"></p>
</form>

<p id="mcc-summary" aria-live="polite"></p>
<ul id="mcc-grid" class="mcc-grid"></ul>
<p class="mcc-note">Product colors here are close screen versions of common fabric colors, not exact matches. Check the real colors on your proof.</p>

<script>
(function(){
  var fabrics=[["Black","#111111"],["Charcoal","#3a3a3c"],["Navy","#1f2a44"],["Forest green","#1e3d2f"],["Maroon","#5a1f2b"],["Royal blue","#1f4fa3"],["Red","#b3202a"],["Heather gray","#9b9b9b"],["Light gray","#d4d4d4"],["Natural canvas","#efe6d2"],["Cream","#f5f0e1"],["White","#ffffff"]];
  var col=document.getElementById('mcc-color'),hex=document.getElementById('mcc-hex'),word=document.getElementById('mcc-word'),grid=document.getElementById('mcc-grid'),sum=document.getElementById('mcc-summary');
  function lum(h){var c=[1,3,5].map(function(i){var v=parseInt(h.substr(i,2),16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);});return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];}
  function ratio(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
  function verdict(r){return r>=4.5?'Stands out':r>=3?'Works for bold shapes':'Hard to see';}
  function esc(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function draw(h){
    var w=esc(word.value||'LOGO');
    var rows=fabrics.map(function(f){return [f[0],f[1],ratio(h,f[1])];}).sort(function(a,b){return b[2]-a[2];});
    grid.innerHTML=rows.map(function(r){return '<li><div class="mcc-sw" style="background:'+r[1]+';color:'+h+'">'+w+'</div><div class="mcc-info"><span class="mcc-good">'+r[0]+'</span><br>'+r[2].toFixed(1)+' to 1: '+verdict(r[2])+'</div></li>';}).join('');
    var good=rows.filter(function(r){return r[2]>=4.5;}).map(function(r){return r[0].toLowerCase();});
    sum.innerHTML=good.length?'<strong>Best for '+h+':</strong> '+good.slice(0,4).join(', ')+'.':'<strong>'+h+'</strong> doesn\'t stand out strongly on any of these colors. Try a lighter or darker version of it, or add an outline in white or black.';
  }
  function fromPicker(){hex.value=col.value;draw(col.value);}
  function fromText(){var v=hex.value.trim();if(v.charAt(0)!=='#')v='#'+v;if(/^#[0-9a-fA-F]{6}$/.test(v)){col.value=v.toLowerCase();draw(v.toLowerCase());}}
  col.addEventListener('input',fromPicker);hex.addEventListener('input',fromText);word.addEventListener('input',function(){draw(col.value);});
  draw(col.value);
})();
</script>

## How the checker works

The checker compares how light or dark your logo color is against each product color and gives a contrast ratio, from 1 to 1 for the same color up to 21 to 1 for black on white. It uses the same formula that web accessibility guidance uses for text. That guidance asks for at least [4.5 to 1 for regular text and 3 to 1 for large text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), and it sets no rule for logos. This page borrows those two numbers as a rule of thumb:

- **4.5 to 1 or more:** your logo stands out, even small or from across a room.
- **3 to 1 to 4.5 to 1:** fine for a big, bold logo, weaker for fine lines or small text.
- **Under 3 to 1:** hard to see from a distance. Pick another product color or adjust the logo.

## When your logo color doesn't work on the product you want

- **Use a one-color version.** Many logos have a white or black version made for exactly this.
- **Add an outline.** A thin white or black outline around the logo lifts it off a close color.
- **Change the product color.** Black, navy, natural canvas and white suit most logos. Our guide on [how to choose merch colors for your brand](/guides/how-to-choose-merch-colors-for-your-brand/) goes further.

## Check it on the proof

Screens show colors differently, and thread, ink and fabric each take color their own way. Use this checker to narrow your choice, then look at the real colors on your proof before anything is made. See [custom hats](/products/custom-hats/), [tote bags](/products/custom-tote-bags/), [socks](/products/custom-socks/) and [blankets](/products/custom-blankets/), read [how ordering works](/how-it-works/), or [start a project](/signup/).
