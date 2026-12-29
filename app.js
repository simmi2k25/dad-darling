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
  {id:"blue-collection", name:"Blue Collection", type:" Promotional essentials", alt:"Blue promotional apparel, bags and accessories"},
  {id:"red-collection", name:"Red Collection", type:"Event merchandise", alt:"Red branded apparel, drinkware, bags and accessories"},
  {id:"gift-box", name:"Executive Gift Box", type:"Personalized gifting", alt:"Brown and gold presentation box with personalized accessories"},
  {id:"team-kit", name:"Team Merchandise", type:"Apparel & accessories", alt:"Navy team apparel and promotional accessories"}
];
const stagePairs = [
  ["coastal-kit","travel-kit"],
  ["royal-kit","gift-box"],
  ["blue-collection","red-collection"]
];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const art = (id,color="navy") => `assets/merch/${id}-${color}.svg`;
const projectById = id => projects.find(p => p.id === id);
const productById = id => products.find(p => p.id === id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const panel = document.querySelector("#panel");
const content = document.querySelector("#panel-content");
const grid = document.querySelector("#product-grid");
let category = "All products", expanded = false, galleryExpanded = false, stage = 0;
let currentProduct = null, currentColor = "navy", editing = -1, view = "";
let quote = [];
try {
  const saved = JSON.parse(localStorage.getItem("dad-darling-quote") || "[]");
  if (Array.isArray(saved)) quote = saved.filter(x => productById(x.id) && colors[x.color] && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 10000).map(x => ({...x, mark:String(x.mark || "").slice(0,120)}));
} catch {}
let toastTimer;
function saveQuote() {
  try { localStorage.setItem("dad-darling-quote", JSON.stringify(quote)); } catch {}
  document.querySelector("#quote-count").textContent = quote.length;
  document.querySelector(".quote-bag").setAttribute("aria-label", `Quote bag, ${quote.length} products`);
}
function toast(message) {
  const el = document.querySelector("#toast");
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
function renderCatalog() {
  document.querySelector("#filters").innerHTML = categories.map(c => `<button class="filter ${c === category ? "active" : ""}" data-filter="${c}" aria-pressed="${c === category}">${c}</button>`).join("");
  const matching = category === "All products" ? products : products.filter(p => p.category === category);
  const visible = category === "All products" && !expanded ? matching.slice(0,4) : matching;
  grid.innerHTML = visible.map(p => `<article class="product-card">
    <button class="product-art" data-product="${p.id}" aria-label="Customize ${p.name}"><img src="${art(p.id)}" alt="Illustrated navy ${p.name}" loading="lazy"></button>
    <div class="product-info"><div class="product-category">${p.category}</div><h3 class="product-name">${p.name}</h3>
      <div class="product-meta">Personalized · Custom pricing</div>
      <button class="customize-button" data-product="${p.id}">Customize ${icon("up")}</button></div></article>`).join("");
  const more = document.querySelector("#show-more");
  more.parentElement.hidden = category !== "All products";
  more.innerHTML = expanded ? `Show fewer products ${icon("left")}` : `View all products ${icon("right")}`;
}
function goCatalog(c = "All products") {
  category = categories.includes(c) ? c : "All products";
  expanded = false; renderCatalog(); closeMenu();
  document.querySelector("#catalog").scrollIntoView({behavior:"smooth"});
}
function renderGallery() {
  const list = galleryExpanded ? projects : projects.slice(0,3);
  document.querySelector("#project-grid").innerHTML = list.map(p => `<button class="project-card" data-project="${p.id}">
    <img src="assets/projects/${p.id}.webp" alt="${p.alt}" loading="lazy">
    <span class="project-info"><span><strong>${p.name}</strong><small>${p.type}</small></span>${icon("up")}</span></button>`).join("");
  document.querySelector("#gallery-more").innerHTML = galleryExpanded ? `Show fewer projects ${icon("left")}` : `View all projects ${icon("right")}`;
}
function setStage(n) {
  stage = (n + stagePairs.length) % stagePairs.length;
  ["stage-main","stage-secondary"].forEach((id,i) => {
    const project = projectById(stagePairs[stage][i]);
    const image = document.getElementById(id);
    image.src = `assets/projects/${project.id}.webp`;
    image.alt = project.alt;
    const frame = image.parentElement;
    frame.style.animation = "none"; void frame.offsetWidth; frame.style.animation = "";
  });
  document.querySelector("#stage-index").textContent = `0${stage + 1} / 0${stagePairs.length}`;
}
function show(viewName, drawer = true) {
  view = viewName;
  closeMenu();
  panel.classList.toggle("drawer", drawer);
  panel.setAttribute("aria-label", ({product:"Customize product",quote:"Quote bag",search:"Search products",request:"Prepare quote request",project:"Branding project"})[viewName] || "Storefront dialog");
}
function present() { if (!panel.open) panel.showModal(); }
function openProduct(id, editIndex = -1) {
  const p = productById(id);
  if (!p) return;
  show("product",false);
  currentProduct = p.id; editing = editIndex;
  const item = editing >= 0 ? quote[editing] : null;
  currentColor = item?.color || "navy";
  content.innerHTML = `<div class="detail-layout">
    <img id="detail-art" src="${art(p.id,currentColor)}" alt="Illustrated product preview">
    <div><div class="product-category">${p.category}</div><h2>${p.name}</h2><p>${p.description}</p>
    <label>Color <span id="color-name">${colorNames[currentColor]}</span></label>
    <div class="color-options">${Object.entries(colors).map(([key,value]) => `<button type="button" class="color-option ${key === currentColor ? "selected" : ""}" style="background:${value}" data-color="${key}" aria-label="${colorNames[key]}" aria-pressed="${key === currentColor}"></button>`).join("")}</div>
    <form id="product-form"><label for="quantity">Quantity</label><input class="quantity-input" id="quantity" type="number" min="1" max="10000" required value="${item?.qty || 25}">
    <label for="branding">Branding details</label><input id="branding" maxlength="120" placeholder="Logo text or print notes" value="${esc(item?.mark || "")}">
    <button class="dark-button" type="submit">${editing >= 0 ? "Update quote item" : "Add to quote"} ${icon("right")}</button></form>
    <p>Illustration shown for color reference.</p></div></div>`;
  present();
}
function openQuote() {
  show("quote");
  const items = quote.map((item,i) => {
    const p = productById(item.id);
    return `<div class="quote-item"><img src="${art(p.id,item.color)}" alt=""><div><h3>${p.name}</h3>
      <p>${colorNames[item.color]} · Qty ${item.qty}</p>${item.mark ? `<p>${esc(item.mark)}</p>` : ""}
      <button class="text-button" data-edit="${i}">Edit</button> · <button class="text-button" data-remove="${i}">Remove</button></div></div>`;
  }).join("");
  content.innerHTML = `<h2>Quote bag</h2>${quote.length ? `${items}<button class="dark-button" data-open="request">Prepare quote request ${icon("right")}</button>` :
    `<p>Your quote bag is empty. Choose products and add your customization details to begin.</p><button class="dark-button" data-shop="All products">Explore products ${icon("right")}</button>
    <button class="outline-button" data-open="request">General enquiry</button>`}`;
  present();
}
function openRequest() {
  show("request");
  content.innerHTML = `<h2>Prepare your request</h2><p>Download a summary to share with your supplier. No information is sent from this website.</p>
    <form id="request-form"><label for="customer">Your name</label><input id="customer" required maxlength="100" autocomplete="name">
    <label for="company">Company</label><input id="company" maxlength="120" autocomplete="organization">
    <label for="email">Email</label><input id="email" type="email" required maxlength="150" autocomplete="email">
    <label for="notes">Additional notes</label><textarea id="notes" rows="4" maxlength="1500" placeholder="Timeline, artwork, delivery details…"></textarea>
    <button class="dark-button" type="submit">Download request ${icon("right")}</button></form>`;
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
    <img src="${art(p.id)}" alt=""><div><button data-product="${p.id}">${p.name}</button><p>${p.category}</p></div></div>`).join("") : "<p>No matching products found.</p>";
}
function openProject(id) {
  const p = projectById(id);
  if (!p) return;
  show("project",false);
  content.innerHTML = `<h2>${p.name}</h2><p>${p.type}</p><img class="project-preview" src="assets/projects/${p.id}.webp" alt="${p.alt}">
    <button class="dark-button" data-shop="All products">Explore products ${icon("right")}</button>`;
  present();
}
function downloadRequest() {
  const name = document.querySelector("#customer").value.trim();
  const company = document.querySelector("#company").value.trim();
  const email = document.querySelector("#email").value.trim();
  const notes = document.querySelector("#notes").value.trim();
  const lines = ["DAD & DARLING — CUSTOM MERCHANDISE QUOTE REQUEST","",`Name: ${name}`,`Company: ${company || "Not specified"}`,`Email: ${email}`,"","Products"];
  if (!quote.length) lines.push("General enquiry");
  quote.forEach((item,i) => {
    lines.push(`${i+1}. ${productById(item.id).name}`,`   Color: ${colorNames[item.color]}`,`   Quantity: ${item.qty}`,`   Branding: ${item.mark || "To be discussed"}`);
  });
  lines.push("","Additional notes",notes || "None","", "Attach your logo artwork when sharing this request.");
  const url = URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url; link.download = "dad-darling-quote-request.txt";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
  content.innerHTML = `<h2>Request prepared</h2><p>Your quote summary is ready to share with your supplier. Attach your logo artwork when you send it.</p>
    <button class="dark-button" data-open="quote">Return to quote bag ${icon("right")}</button>`;
  toast("Quote summary downloaded");
}
document.addEventListener("click", event => {
  const target = event.target.closest("button,a");
  if (!target) return;
  const d = target.dataset;
  if (target.matches(".brand")) { event.preventDefault(); closeMenu(); window.scrollTo({top:0,behavior:"smooth"}); return; }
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
    document.querySelector("#detail-art").src = art(currentProduct,currentColor);
    document.querySelector("#color-name").textContent = colorNames[currentColor];
    content.querySelectorAll("[data-color]").forEach(b => { const active = b.dataset.color === currentColor; b.classList.toggle("selected",active); b.setAttribute("aria-pressed",String(active)); });
    return;
  }
  if (d.edit !== undefined) { const i = Number(d.edit); if (quote[i]) openProduct(quote[i].id,i); return; }
  if (d.remove !== undefined) { quote.splice(Number(d.remove),1); saveQuote(); openQuote(); return; }
  if (target.id === "menu-toggle") {
    const nav = document.querySelector("#mobile-nav"); nav.hidden = !nav.hidden;
    target.setAttribute("aria-expanded",String(!nav.hidden)); target.setAttribute("aria-label",nav.hidden ? "Open menu" : "Close menu");
  } else if (target.id === "stage-prev") setStage(stage-1);
  else if (target.id === "stage-next") setStage(stage+1);
  else if (target.id === "show-more") { expanded = !expanded; renderCatalog(); if (!expanded) document.querySelector("#catalog").scrollIntoView({behavior:"smooth"}); }
  else if (target.id === "gallery-more") { galleryExpanded = !galleryExpanded; renderGallery(); if (!galleryExpanded) document.querySelector("#gallery").scrollIntoView({behavior:"smooth"}); }
  else if (target.id === "panel-close") panel.close();
  else if (target.closest(".mobile-nav")) closeMenu();
});
document.addEventListener("input", event => { if (event.target.id === "search-input") searchResults(event.target.value); });
document.addEventListener("submit", event => {
  if (event.target.id === "product-form") {
    event.preventDefault();
    const qty = Number(document.querySelector("#quantity").value);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000) return;
    const item = {id:currentProduct,color:currentColor,qty,mark:document.querySelector("#branding").value.trim()};
    if (editing >= 0 && quote[editing]) quote[editing] = item;
    else quote.push(item);
    saveQuote(); openQuote(); toast("Quote bag updated");
  } else if (event.target.id === "request-form") { event.preventDefault(); downloadRequest(); }
});
panel.addEventListener("click", event => {
  if (event.target === panel) {
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  }
});
window.addEventListener("resize", () => { if (window.innerWidth > 780) closeMenu(); });
saveQuote(); renderCatalog(); renderGallery();
