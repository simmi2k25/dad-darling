const products = [
  {id:"tshirt", name:"Custom T-shirt", category:"Apparel", description:"A classic crewneck tee for team uniforms, promotions and everyday brand merchandise."},
  {id:"tote", name:"Branded Tote Bag", category:"Bags", description:"A roomy carry bag with long handles and a generous surface for your brand artwork."},
  {id:"bottle", name:"Insulated Bottle", category:"Drinkware", description:"A reusable bottle with a sleek finish, suited to branded events and client gifts."},
  {id:"gift", name:"Signature Gift Box", category:"Gift sets", description:"A ribbon-finished presentation box for a curated selection of branded gifts."},
  {id:"hoodie", name:"Pullover Hoodie", category:"Apparel", description:"A relaxed hooded layer with a front pouch and space for a custom print."},
  {id:"cap", name:"Classic Logo Cap", category:"Apparel", description:"A curved-brim cap with a structured crown for embroidered or printed branding."},
  {id:"mug", name:"Branded Ceramic Mug", category:"Drinkware", description:"A classic handled mug for office gifts, hospitality and promotional campaigns."},
  {id:"notebook", name:"Notebook & Pen Set", category:"Stationery", description:"A hard-cover notebook paired with a matching pen for meetings and welcome packs."},
  {id:"umbrella", name:"Logo Umbrella", category:"Accessories", description:"A full-size umbrella with a broad canopy for a visible branded finish."},
  {id:"lanyard", name:"Custom Lanyard", category:"Accessories", description:"A printed lanyard with a metal attachment for badges and event passes."}
];
const categories = ["All products","Apparel","Bags","Drinkware","Stationery","Gift sets","Accessories"];
const colors = {navy:"#23456f",blue:"#285fce",red:"#b52b3d",black:"#292d39",ivory:"#d9cbb2"};
const colorNames = {navy:"Navy",blue:"Royal blue",red:"Red",black:"Black",ivory:"Ivory"};
const projects = [
  {id:"coastal-kit", name:"Coastal Leads", type:"Corporate gifting", alt:"Navy branded tote, bottle, mug, notebook and pen arranged together"},
  {id:"travel-kit", name:"Al Thuraia", type:"Travel merchandise", alt:"White and navy branded polo, cap, tote and desk accessories"},
  {id:"royal-kit", name:"Royal Noodle House", type:"Hospitality merchandise", alt:"White branded apparel and gift items with black and gold details"},
  {id:"blue-collection", name:"Blue Collection", type:"Promotional essentials", alt:"Blue promotional apparel, bags and accessories"},
  {id:"red-collection", name:"Red Collection", type:"Event merchandise", alt:"Red branded apparel, drinkware, bags and accessories"},
  {id:"gift-box", name:"Executive Gift Box", type:"Personalized gifting", alt:"Brown and gold presentation box with personalized accessories"},
  {id:"team-kit", name:"Team Merchandise", type:"Apparel and accessories", alt:"Navy team apparel and promotional accessories"}
];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
// How wide the printed name may be on each drawing, and its largest type size.
const printArea = {tshirt:[46,17],tote:[140,46],bottle:[78,26],hoodie:[78,24],cap:[96,30],mug:[118,38],notebook:[92,32],umbrella:[48,17],lanyard:[44,13]};
const art = (id,color="navy",name=brandName) => {
  const text = name || "D&D", [width,max] = printArea[id] || [80,20];
  const size = Math.min(max, width / (text.length * .62)).toFixed(1);
  return "data:image/svg+xml," + encodeURIComponent(window.ART[id][color].replace("{size}", size).replace("{name}", () => esc(text)).replace("<defs>", `<defs><style>@font-face{font-family:BrandPrint;src:url(${window.ART_FONT})}</style>`));
};
// Real product photos: plain white items on a clear background, in assets/products/.
// at: where the name goes, as fractions of the photo [centre x, centre y, max width, max height, degrees].
// keep: a second file, <file>-keep.webp, holds the parts that never change color (caps, ribbons, pens).
// ink: the name sits on a white card, so it is printed in the product color.
const photos = {
  tshirt:{at:[.51,.36,.36,.11]}, tote:{at:[.5,.62,.68,.16]}, bottle:{keep:true, at:[.5,.6,1.75,.13,-90]},
  gift:{keep:true, at:[.7,.84,.48,.09]}, hoodie:{at:[.46,.44,.42,.09]}, cap:{at:[.5,.55,.5,.19]},
  mug:{at:[.66,.5,.5,.14]}, notebook:{keep:true, at:[.33,.46,.5,.11]}, umbrella:{keep:true, at:[.7,.53,.2,.08,-8]},
  lanyard:{keep:true, ink:true, at:[.185,.69,.23,.07,-3]}
};
const loaded = {};
const load = src => loaded[src] ||= new Promise((done,fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
const pic = (id,color,name,label="",extra="") => `<canvas class="pic" width="960" height="700" data-pic="${id}" data-color-key="${color}" data-print="${esc(name)}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} ${extra}></canvas>`;
async function paintPic(canvas) {
  const {pic:id,colorKey:color,print:name} = canvas.dataset, job = canvas.job = {}, photo = photos[id], g = canvas.getContext("2d"), {width:W,height:H} = canvas;
  try {
    const image = await load(photo ? `assets/products/${id}.webp` : art(id,color,name)), keep = photo?.keep && await load(`assets/products/${id}-keep.webp`);
    if (photo) await document.fonts.load("600 40px BrandPrint").catch(() => {});
    if (canvas.job !== job) return; // a newer color or name is on its way
    const k = Math.min(W / image.width, H / image.height) * (photo ? .9 : 1), w = image.width * k, h = image.height * k, x = (W - w) / 2, y = (H - h) / 2;
    g.globalCompositeOperation = "source-over"; g.clearRect(0,0,W,H);
    g.drawImage(image,x,y,w,h);
    if (!photo) return;
    // Multiply keeps the folds and shadows of the photo, screen brings its highlights back.
    g.globalCompositeOperation = "multiply"; g.fillStyle = colors[color]; g.fillRect(0,0,W,H);
    g.globalCompositeOperation = "screen"; g.globalAlpha = .05; g.drawImage(image,x,y,w,h); g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in"; g.drawImage(image,x,y,w,h);
    if (keep) { g.globalCompositeOperation = "source-over"; g.drawImage(keep,x,y,w,h); }
    if (!photo.at) return;
    const [px,py,pw,ph,turn=0] = photo.at, text = name || "D&D";
    g.save(); g.globalCompositeOperation = "source-atop"; g.translate(x + px * w,y + py * h); g.rotate(turn * Math.PI / 180);
    g.font = "600 100px BrandPrint, Arial, sans-serif";
    const size = Math.min(ph * h, pw * w / g.measureText(text).width * 100);
    g.font = `600 ${size}px BrandPrint, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.globalAlpha = .94;
    g.fillStyle = color === "ivory" ? "#16305a" : photo.ink ? colors[color] : "#fff"; g.fillText(text,0,0); g.restore();
  } catch (error) { if (photo) { delete photos[id]; paintPic(canvas); } } // fall back to the drawing
}
const paintPics = root => root.querySelectorAll("canvas[data-pic]").forEach(paintPic);
function repaint(canvas,color,name) { canvas.dataset.colorKey = color; canvas.dataset.print = name; paintPic(canvas); }
const projectById = id => projects.find(p => p.id === id);
const productById = id => products.find(p => p.id === id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const panel = document.querySelector("#panel");
const content = document.querySelector("#panel-content");
const grid = document.querySelector("#product-grid");
let category = "All products", expanded = false, stage = null, brandName = "", stageColor = "navy";
const cardColors = {};
let currentProduct = null, currentColor = "navy", editing = -1, view = "";
let quote = [];
try {
  const saved = JSON.parse(localStorage.getItem("dad-darling-quote") || "[]");
  if (Array.isArray(saved)) quote = saved.filter(x => productById(x.id) && colors[x.color] && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 10000).map(x => ({...x, mark:String(x.mark || "").slice(0,120), note:String(x.note || "").slice(0,200)}));
  brandName = String(localStorage.getItem("dad-darling-brand") || "").slice(0,22);
} catch {}
let toastTimer, nameTimer;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
function saveQuote() {
  try { localStorage.setItem("dad-darling-quote", JSON.stringify(quote)); } catch {}
  document.querySelector("#quote-count").textContent = quote.length;
  document.querySelector(".quote-bag").setAttribute("aria-label", `Quote bag, ${quote.length} products`);
}
function toast(message) {
  const el = document.querySelector("#toast");
  (panel.open ? panel : document.body).append(el); // stay above an open dialog
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 2200);
}
function closeMenu() {
  document.querySelector("#mobile-nav").hidden = true;
  const button = document.querySelector("#menu-toggle");
  button.setAttribute("aria-expanded","false");
  button.setAttribute("aria-label","Open menu");
}
const swatches = (selected, attr, label) => Object.entries(colors).map(([key,value]) => `<button type="button" class="swatch ${key === selected ? "selected" : ""}" style="--c:${value}" ${attr}="${key}" aria-label="${label}${colorNames[key]}" aria-pressed="${key === selected}"></button>`).join("");
function markSwatch(group, attr, key) {
  group.querySelectorAll(`[${attr}]`).forEach(b => { const on = b.getAttribute(attr) === key; b.classList.toggle("selected",on); b.setAttribute("aria-pressed",String(on)); });
}
function renderCatalog() {
  document.querySelector("#filters").innerHTML = categories.map(c => `<button class="filter ${c === category ? "active" : ""}" data-filter="${c}" aria-pressed="${c === category}">${c}</button>`).join("");
  const matching = category === "All products" ? products : products.filter(p => p.category === category);
  const visible = category === "All products" && !expanded ? matching.slice(0,5) : matching;
  grid.className = `product-grid ${category === "All products" ? "mosaic" : "few"}`;
  grid.innerHTML = visible.map((p,i) => { const c = cardColors[p.id] || stageColor; return `<article class="product-card" data-tone="${c}" data-card="${p.id}" style="--i:${i}">
    <button class="product-art" data-product="${p.id}" aria-label="Customize ${p.name}">${pic(p.id,c,brandName,`${p.name} in ${colorNames[c]}`)}</button>
    <div class="product-info"><div><h3>${p.name}</h3><span>${p.category}</span></div>
      <div class="swatches" role="group" aria-label="${p.name} color">${swatches(c,"data-card-color",`${p.name} in `)}</div></div></article>`; }).join("");
  paintPics(grid);
  const more = document.querySelector("#show-more");
  more.parentElement.hidden = category !== "All products";
  more.textContent = expanded ? "Show fewer products" : "View all products";
}
// Repaints the drawings in place, so typing a name does not rebuild the grid.
function repaintCards() {
  grid.querySelectorAll("[data-card]").forEach(card => {
    const id = card.dataset.card, c = cardColors[id] || stageColor, img = card.querySelector("canvas");
    card.dataset.tone = c; img.setAttribute("aria-label",`${productById(id).name} in ${colorNames[c]}`); repaint(img,c,brandName);
    markSwatch(card,"data-card-color",c);
  });
}
function goCatalog(c = "All products") {
  category = categories.includes(c) ? c : "All products";
  expanded = false; renderCatalog(); closeMenu();
  document.querySelector("#catalog").scrollIntoView({behavior:reduceMotion.matches ? "auto" : "smooth"});
}
function renderGallery() {
  document.querySelector("#project-rail").innerHTML = projects.map(p => `<button class="project-card" data-project="${p.id}">
    <span class="project-image"><img src="assets/projects/${p.id}.webp" alt="${p.alt}" loading="lazy"></span>
    <strong>${p.name}</strong><small>${p.type}</small></button>`).join("");
}
function slideGallery(direction) {
  const rail = document.querySelector("#project-rail"), card = rail.firstElementChild;
  rail.scrollBy({left:direction * (card.offsetWidth + 20), behavior:reduceMotion.matches ? "auto" : "smooth"});
}
function show(viewName, drawer = true) {
  view = viewName;
  closeMenu();
  panel.classList.toggle("drawer", drawer);
  panel.setAttribute("aria-label", ({product:"Customize product",quote:"Quote bag",search:"Search products",request:"Prepare quote request",project:"Branding project"})[viewName] || "Storefront dialog");
}
function present() { paintPics(content); if (!panel.open) panel.showModal(); }
function openProduct(id, editIndex = -1) {
  const p = productById(id);
  if (!p) return;
  show("product",false);
  currentProduct = p.id; editing = editIndex;
  const item = editing >= 0 ? quote[editing] : null;
  currentColor = item?.color || cardColors[id] || stageColor;
  const mark = item ? item.mark : brandName;
  content.innerHTML = `<div class="detail-layout">
    <div class="detail-art" data-tone="${currentColor}">${pic(p.id,currentColor,mark,`${p.name} preview`,'id="detail-art"')}</div>
    <div class="detail-form"><h2>${p.name}</h2><p>${p.description}</p>
    <div class="field-name">Color: <span id="color-name">${colorNames[currentColor]}</span></div>
    <div class="swatches">${swatches(currentColor,"data-color","")}</div>
    <form id="product-form"><label for="quantity">Quantity</label><input class="quantity-input" id="quantity" type="number" min="1" max="10000" required value="${item?.qty || 25}">
    <label for="branding">Name to print</label><input id="branding" maxlength="120" autocomplete="off" placeholder="Your brand name" value="${esc(mark || "")}">
    <label for="print-note">Print notes, optional</label><input id="print-note" maxlength="200" placeholder="Logo artwork, placement, finish" value="${esc(item?.note || "")}">
    <button class="button solid" type="submit">${editing >= 0 ? "Update item" : "Add to quote"}</button></form>
    <p class="fine">Photo shown for color and name reference. The final item may differ slightly.</p></div></div>`;
  present();
}
function openQuote() {
  show("quote");
  const items = quote.map((item,i) => {
    const p = productById(item.id);
    return `<div class="quote-item"><span class="thumb" data-tone="${item.color}">${pic(p.id,item.color,item.mark)}</span><div><h3>${p.name}</h3>
      <p>${colorNames[item.color]}, quantity ${item.qty}</p>${item.mark ? `<p>Print: ${esc(item.mark)}</p>` : ""}${item.note ? `<p>${esc(item.note)}</p>` : ""}
      <button class="text-button" data-edit="${i}">Edit</button> <button class="text-button" data-remove="${i}">Remove</button></div></div>`;
  }).join("");
  content.innerHTML = `<h2>Quote bag</h2>${quote.length ? `${items}<button class="button solid" data-open="request">Prepare quote request</button>` :
    `<p>Your quote bag is empty. Choose products and add your customization details to begin.</p><button class="button solid" data-shop="All products">Explore products</button>
    <button class="button outline" data-open="request">General enquiry</button>`}`;
  present();
}
function openRequest() {
  show("request");
  content.innerHTML = `<h2>Prepare your request</h2><p>Download or copy a summary to share with your supplier. No information is sent from this website.</p>
    <form id="request-form"><label for="customer">Your name</label><input id="customer" required maxlength="100" autocomplete="name">
    <label for="company">Company</label><input id="company" maxlength="120" autocomplete="organization">
    <label for="email">Email</label><input id="email" type="email" required maxlength="150" autocomplete="email">
    <label for="notes">Additional notes</label><textarea id="notes" rows="4" maxlength="1500" placeholder="Timeline, artwork, delivery details…"></textarea>
    <button class="button solid" type="submit">Download request</button> <button class="button outline" type="submit" value="copy">Copy request</button></form>`;
  present();
}
function openSearch() {
  show("search");
  content.innerHTML = `<h2>Search products</h2><label for="search-input">Product or category</label><input id="search-input" type="search" placeholder="Try tote, mug or apparel"><div id="search-results"></div>`;
  searchResults("");
  present();
  requestAnimationFrame(() => document.querySelector("#search-input")?.focus());
}
function searchResults(value) {
  const query = value.trim().toLowerCase();
  const list = products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(query));
  document.querySelector("#search-results").innerHTML = list.length ? list.map(p => `<div class="search-item">
    <span class="thumb" data-tone="${stageColor}">${pic(p.id,stageColor,brandName)}</span><div><button data-product="${p.id}">${p.name}</button><p>${p.category}</p></div></div>`).join("") : "<p>No matching products found.</p>";
  paintPics(document.querySelector("#search-results"));
}
function openProject(id) {
  const p = projectById(id);
  if (!p) return;
  show("project",false);
  content.innerHTML = `<h2>${p.name}</h2><p>${p.type}</p><img class="project-preview" src="assets/projects/${p.id}.webp" alt="${p.alt}">
    <button class="button solid" data-shop="All products">Explore products</button>`;
  present();
}
async function sendRequest(copy) {
  const name = document.querySelector("#customer").value.trim();
  const company = document.querySelector("#company").value.trim();
  const email = document.querySelector("#email").value.trim();
  const notes = document.querySelector("#notes").value.trim();
  const lines = ["DAD & DARLING: CUSTOM MERCHANDISE QUOTE REQUEST","",`Name: ${name}`,`Company: ${company || "Not specified"}`,`Email: ${email}`,"","Products"];
  if (!quote.length) lines.push("General enquiry");
  quote.forEach((item,i) => {
    lines.push(`${i+1}. ${productById(item.id).name}`,`   Color: ${colorNames[item.color]}`,`   Quantity: ${item.qty}`,`   Name to print: ${item.mark || "To be discussed"}`);
    if (item.note) lines.push(`   Print notes: ${item.note}`);
  });
  lines.push("","Additional notes",notes || "None","", "Attach your logo artwork when sharing this request.");
  if (copy) {
    try { await navigator.clipboard.writeText(lines.join("\n")); } catch { toast("Copy was blocked. Use Download request instead."); return; }
    toast("Quote summary copied"); return;
  }
  const url = URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url; link.download = "dad-darling-quote-request.txt";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  content.innerHTML = `<h2>Request prepared</h2><p>Your quote summary is ready to share with your supplier. Attach your logo artwork when you send it.</p>
    <button class="button solid" data-open="quote">Return to quote bag</button>`;
  toast("Quote summary downloaded");
}
document.addEventListener("click", event => {
  const target = event.target.closest("button,a");
  if (!target) return;
  const d = target.dataset;
  if (target.matches(".brand")) { event.preventDefault(); closeMenu(); window.scrollTo({top:0,behavior:reduceMotion.matches ? "auto" : "smooth"}); return; }
  if (d.filter) { category = d.filter; expanded = false; renderCatalog(); return; }
  if (d.shop) { if (panel.open) panel.close(); goCatalog(d.shop); return; }
  if (d.category) { event.preventDefault(); goCatalog(d.category); return; }
  if (d.product) { openProduct(d.product); return; }
  if (d.project) { openProject(d.project); return; }
  if (d.open) {
    if (d.open === "quote") openQuote();
    else if (d.open === "search") openSearch();
    else if (d.open === "request") openRequest();
    return;
  }
  if (d.color) {
    currentColor = d.color;
    const picture = document.querySelector("#detail-art");
    repaint(picture,currentColor,document.querySelector("#branding").value.trim()); picture.parentElement.dataset.tone = currentColor;
    document.querySelector("#color-name").textContent = colorNames[currentColor];
    markSwatch(content,"data-color",currentColor);
    return;
  }
  if (d.cardColor) { cardColors[target.closest("[data-card]").dataset.card] = d.cardColor; repaintCards(); return; }
  if (d.stageColor) { setStageColor(d.stageColor); return; }
  if (d.edit !== undefined) { const i = Number(d.edit); if (quote[i]) openProduct(quote[i].id,i); return; }
  if (d.remove !== undefined) { quote.splice(Number(d.remove),1); saveQuote(); openQuote(); return; }
  if (target.id === "menu-toggle") {
    const nav = document.querySelector("#mobile-nav"); nav.hidden = !nav.hidden;
    target.setAttribute("aria-expanded",String(!nav.hidden)); target.setAttribute("aria-label",nav.hidden ? "Open menu" : "Close menu");
  } else if (target.id === "gallery-prev") slideGallery(-1);
  else if (target.id === "gallery-next") slideGallery(1);
  else if (target.id === "stage-pause") {
    const paused = target.dataset.paused !== "true"; target.dataset.paused = paused; stage?.pause(paused);
    target.setAttribute("aria-label", paused ? "Play animation" : "Pause animation"); target.innerHTML = icon(paused ? "play" : "pause");
  }
  else if (target.id === "show-more") { expanded = !expanded; renderCatalog(); if (!expanded) document.querySelector("#catalog").scrollIntoView({behavior:reduceMotion.matches ? "auto" : "smooth"}); }
  else if (target.id === "panel-close") panel.close();
  else if (target.closest(".mobile-nav")) closeMenu();
});
document.addEventListener("input", event => {
  const {id,value} = event.target;
  if (id === "search-input") searchResults(value);
  else if (id === "branding") repaint(document.querySelector("#detail-art"),currentColor,value.trim());
  else if (id === "brand-input") { clearTimeout(nameTimer); nameTimer = setTimeout(() => setBrand(value.trim()), 260); }
});
document.addEventListener("submit", event => {
  if (event.target.id === "product-form") {
    event.preventDefault();
    const qty = Number(document.querySelector("#quantity").value);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000) return;
    const item = {id:currentProduct,color:currentColor,qty,mark:document.querySelector("#branding").value.trim(),note:document.querySelector("#print-note").value.trim()};
    if (editing >= 0 && quote[editing]) quote[editing] = item;
    else quote.push(item);
    saveQuote(); openQuote(); toast("Quote bag updated");
  } else if (event.target.id === "request-form") { event.preventDefault(); sendRequest(event.submitter?.value === "copy"); }
  else if (event.target.id === "studio") { event.preventDefault(); clearTimeout(nameTimer); setBrand(document.querySelector("#brand-input").value.trim()); document.activeElement.blur(); }
});
panel.addEventListener("click", event => {
  if (event.target === panel) {
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  }
});
window.addEventListener("resize", () => { if (window.innerWidth > 1000) closeMenu(); });

// The name and color chosen in the hero carry through the whole shop.
function setBrand(name) {
  if (name === brandName) return;
  brandName = name;
  try { localStorage.setItem("dad-darling-brand", name); } catch {}
  stage?.setName(name); repaintCards();
}
function setStageColor(color) {
  stageColor = color; document.documentElement.dataset.tone = color;
  Object.keys(cardColors).forEach(k => delete cardColors[k]);
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--stage").trim();
  markSwatch(document.querySelector("#stage-colors"),"data-stage-color",color);
  stage?.setColor(color); repaintCards();
}
// Details for the item under the pointer in the 3D stage.
const spots = {
  gift:{print:"on the front of the box"}, tote:{print:"across the front"}, mug:{print:"on the side"}, bottle:{print:"down the side"}, notebook:{print:"on the cover"},
  pen:{product:"notebook", name:"Matching Pen", description:"A slim pen in the same color as the notebook, with gold details. It comes with the Notebook & Pen Set."}
};
const spot = document.querySelector("#spot");
let spotSide = "";
function showSpot(id) {
  spot.classList.toggle("open",Boolean(id)); spotSide = "";
  if (!id) return;
  const s = spots[id], p = productById(s.product || id);
  spot.innerHTML = `<div class="spot-body"><h2>${esc(s.name || p.name)}</h2><p>${esc(s.description || p.description)}</p>
    <dl><div><dt>Color</dt><dd><i style="background:${colors[stageColor]}"></i>${colorNames[stageColor]}</dd></div>${s.print ? `<div><dt>Printed</dt><dd>${esc(brandName || "Your name")}, ${s.print}</dd></div>` : ""}</dl>
    <span class="spot-hint">${matchMedia("(hover:hover)").matches ? "Click to customize" : "Tap again to customize"}</span></div>`;
}
// Sits beside the item, on whichever side has room. Phones get it above or below instead.
function placeSpot(id,box) {
  const w = spot.offsetWidth, h = spot.offsetHeight, gap = 22;
  let x, y;
  if (box.width < 620) {
    spotSide ||= /tote|bottle/.test(id) ? "bottom" : "top";
    x = (box.width - w) / 2; y = spotSide === "top" ? 4 : box.height - h;
  } else {
    spotSide ||= box.right + gap + w < box.width - 16 ? "right" : "left";
    x = spotSide === "right" ? box.right + gap : Math.max(16,box.left - gap - w);
    y = Math.min(Math.max((box.top + box.bottom) / 2 - h / 2,20),box.height - h - 24);
  }
  spot.dataset.side = spotSide; spot.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
}
// The same details from the keyboard: each item is a button that appears only to focus and screen readers.
function addSpotKeys(host) {
  const list = document.createElement("div"); list.className = "spot-keys"; list.setAttribute("role","group"); list.setAttribute("aria-label","Products on the stage");
  list.innerHTML = Object.entries(spots).map(([id,s]) => { const p = productById(s.product || id); return `<button type="button" data-product="${p.id}" data-spot="${id}">${esc(s.name || p.name)}. ${esc(s.description || p.description)}</button>`; }).join("");
  list.addEventListener("focusin",e => { if (e.target.matches(":focus-visible")) stage.focus(e.target.dataset.spot); });
  list.addEventListener("focusout",() => stage.focus(null));
  host.append(list);
}
function startStage() {
  const host = document.querySelector("#stage");
  const script = document.createElement("script");
  script.src = "hero3d.js";
  script.onerror = () => host.classList.add("no-3d");
  script.onload = async () => {
    try {
      await Promise.race([document.fonts.load("600 90px BrandPrint"), new Promise(r => setTimeout(r,2500))]);
      stage = window.HeroStage.mount({host, name:brandName, color:stageColor, still:reduceMotion.matches, onFocus:showSpot, onMove:placeSpot, onSelect:id => { stage.focus(null); openProduct(spots[id].product || id); }});
      addSpotKeys(host);
      host.classList.add("ready");
      document.querySelector("#stage-pause").hidden = reduceMotion.matches;
    } catch (error) { console.warn("3D stage unavailable, showing the still image.", error); host.classList.add("no-3d"); }
  };
  document.head.append(script);
}
document.querySelector("#stage-colors").innerHTML = swatches(stageColor,"data-stage-color","");
document.querySelector("#brand-input").value = brandName;
document.documentElement.dataset.tone = stageColor;
document.documentElement.classList.add("js");
saveQuote(); renderCatalog(); renderGallery();
if (document.readyState === "complete") startStage(); else addEventListener("load", startStage);
// Stitch the thread once, when the steps come into view.
const steps = document.querySelector("#steps");
if (reduceMotion.matches) steps.classList.add("sewn");
else new IntersectionObserver((entries,watch) => { if (entries.some(e => e.isIntersecting)) { steps.classList.add("sewn"); watch.disconnect(); } }, {threshold:.45}).observe(steps);
