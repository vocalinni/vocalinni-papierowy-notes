const STORAGE_KEY = "papierowy-notes-data-v1";
const DEFAULT_CATEGORIES = ["Warzywa i owoce", "Pieczywo", "Nabiał", "Mięso i ryby", "Napoje", "Chemia", "Przekąski", "Pozostałe"];
const CATEGORY_RULES = [
  ["Warzywa i owoce", ["jabł", "banan", "pomidor", "ogórek", "marchew", "ziemniak", "sałat", "cebula", "papryk", "cytryn", "trusk", "winog"]],
  ["Pieczywo", ["chleb", "bułk", "bagiet", "tost", "rogal"]],
  ["Nabiał", ["mleko", "ser", "jogurt", "masło", "śmietan", "twaróg", "jajk"]],
  ["Mięso i ryby", ["kurcz", "wołow", "wieprz", "szynk", "kiełbas", "łosoś", "tuńczyk", "ryb"]],
  ["Napoje", ["woda", "sok", "cola", "kawa", "herbat", "napój"]],
  ["Chemia", ["płyn", "proszek", "papier toalet", "mydło", "szampon", "pasta do zęb", "detergent"]],
  ["Przekąski", ["czekolad", "chips", "ciast", "baton", "orzech", "palusz"]]
];

let currentListId = null;
let previousView = "listsView";
let editingProductId = null;
let nameDialogMode = "add";
let longPressTimer = null;
let suppressNextClick = false;

const $ = id => document.getElementById(id);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

let data = loadData();
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.lists)) return { lists: saved.lists, customCategories: saved.customCategories || [] };
  } catch {}
  return { lists: [{ id: uid(), name: "Zakupy", products: [] }], customCategories: [] };
}
function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function allCategories() { return [...DEFAULT_CATEGORIES, ...data.customCategories]; }
function guessCategory(name) {
  const lower = name.toLocaleLowerCase("pl");
  for (const [category, words] of CATEGORY_RULES) if (words.some(word => lower.includes(word))) return category;
  return "Pozostałe";
}
function currentList() { return data.lists.find(list => list.id === currentListId); }
function showView(id) {
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === id));
}
function toast(message) {
  const node = $("toast"); node.textContent = message; node.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove("show"), 1900);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function renderLists() {
  const container = $("listsContainer"); container.innerHTML = "";
  $("emptyLists").classList.toggle("hidden", data.lists.length > 0);
  data.lists.forEach(list => {
    const pending = list.products.filter(p => !p.checked).length;
    const wrap = document.createElement("div");
    wrap.className = "list-card-wrap";
    const card = document.createElement("button");
    card.className = "list-card";
    card.innerHTML = `<span class="list-icon">📓</span><span class="list-card-main"><span class="list-card-title">${escapeHTML(list.name)}</span><span class="list-card-meta">${pending} do kupienia · ${list.products.length} łącznie</span></span><span class="chevron">›</span>`;
    card.addEventListener("click", () => openList(list.id));
    card.addEventListener("contextmenu", event => { event.preventDefault(); renameList(list.id); });
    const remove = document.createElement("button");
    remove.className = "delete-list-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Usuń listę ${list.name}`);
    remove.addEventListener("click", () => {
      if (!confirm(`Usunąć listę „${list.name}” wraz z produktami?`)) return;
      data.lists = data.lists.filter(item => item.id !== list.id);
      saveData(); renderLists(); toast("Lista usunięta");
    });
    wrap.append(card, remove);
    container.appendChild(wrap);
  });
}
function openList(id) {
  currentListId = id;
  $("sortSelect").value = "manual";
  renderProducts();
  showView("detailView");
}
function renderProducts() {
  const list = currentList(); if (!list) return;
  $("currentListName").textContent = list.name;
  const total = list.products.length, checked = list.products.filter(p => p.checked).length;
  const percent = total ? Math.round(checked / total * 100) : 0;
  $("progressLabel").textContent = `${checked} z ${total} kupione`;
  $("progressPercent").textContent = `${percent}%`;
  $("progressBar").style.width = `${percent}%`;
  $("progressRing").style.background = `conic-gradient(var(--red) ${percent * 3.6}deg, transparent 0)`;
  const mode = $("sortSelect").value;
  let products = [...list.products];
  if (mode === "alpha") products.sort((a,b) => a.name.localeCompare(b.name, "pl"));
  if (mode === "category") products.sort((a,b) => a.category.localeCompare(b.category, "pl") || a.name.localeCompare(b.name, "pl"));
  const container = $("productsContainer"); container.innerHTML = "";
  if (!products.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">✎</div><h3>Lista jest pusta</h3><p>Dodaj pierwszy produkt poniżej.</p></div>`;
  }
  products.forEach(product => {
    const row = document.createElement("div");
    row.className = `product-row${product.checked ? " checked" : ""}`;
    row.innerHTML = `<span class="checkmark">${product.checked ? "✓" : ""}</span><span class="product-copy"><span class="product-name">${escapeHTML(product.name)} <span class="product-quantity">${escapeHTML(formatQuantity(product))}</span></span><span class="product-category">${escapeHTML(product.category || "Pozostałe")}</span></span><button class="product-menu" aria-label="Edytuj produkt">···</button>`;
    row.addEventListener("click", event => {
      if (suppressNextClick) { suppressNextClick = false; return; }
      if (event.target.closest(".product-menu")) return;
      product.checked = !product.checked; saveData(); renderProducts();
    });
    row.querySelector(".product-menu").addEventListener("click", event => { event.stopPropagation(); editProduct(product.id); });
    row.addEventListener("touchstart", () => {
      longPressTimer = setTimeout(() => { suppressNextClick = true; editProduct(product.id); }, 600);
    }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach(type => row.addEventListener(type, () => clearTimeout(longPressTimer), { passive: true }));
    container.appendChild(row);
  });
  $("clearCheckedBtn").disabled = checked === 0;
  $("clearCheckedBtn").style.opacity = checked === 0 ? ".4" : "1";
}
function formatQuantity(product) {
  const quantity = product.quantity ?? 1;
  const unit = product.unit || "szt.";
  return `${quantity} ${unit}`;
}
function addProduct() {
  const input = $("productInput"), name = input.value.trim();
  if (!name || !currentList()) return;
  const quantityInput = $("productQuantity");
  const quantity = Number(quantityInput.value);
  if (!Number.isFinite(quantity) || quantity <= 0) { toast("Podaj prawidłową ilość"); quantityInput.focus(); return; }
  currentList().products.push({ id: uid(), name, quantity, unit: $("productUnit").value, category: guessCategory(name), checked: false });
  input.value = ""; quantityInput.value = "1"; $("productUnit").value = "szt.";
  saveData(); renderProducts(); input.focus();
}
function editProduct(id) {
  const product = currentList()?.products.find(p => p.id === id); if (!product) return;
  editingProductId = id;
  $("editProductName").value = product.name;
  $("editProductQuantity").value = product.quantity ?? 1;
  $("editProductUnit").value = product.unit || "szt.";
  $("editProductCategory").innerHTML = allCategories().map(category => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  $("editProductCategory").value = product.category;
  $("productDialog").showModal();
}
function saveProductEdit() {
  const product = currentList()?.products.find(p => p.id === editingProductId); if (!product) return;
  const name = $("editProductName").value.trim(); if (!name) return;
  const quantity = Number($("editProductQuantity").value);
  if (!Number.isFinite(quantity) || quantity <= 0) { toast("Podaj prawidłową ilość"); $("editProductQuantity").focus(); return; }
  product.name = name; product.quantity = quantity; product.unit = $("editProductUnit").value; product.category = $("editProductCategory").value;
  saveData(); renderProducts(); $("productDialog").close();
}
function deleteProduct() {
  const list = currentList(); if (!list) return;
  list.products = list.products.filter(p => p.id !== editingProductId);
  saveData(); renderProducts(); $("productDialog").close(); toast("Produkt usunięty");
}
function moveEditedProduct(direction) {
  const list = currentList(); if (!list) return;
  const index = list.products.findIndex(product => product.id === editingProductId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.products.length) return;
  [list.products[index], list.products[target]] = [list.products[target], list.products[index]];
  saveData(); renderProducts();
  $("productDialog").close();
}
function openNameDialog(mode, value = "") {
  nameDialogMode = mode;
  $("nameDialogTitle").textContent = mode === "rename" ? "Zmień nazwę listy" : "Nowa lista";
  $("nameDialogInput").value = value;
  $("nameDialog").showModal();
  setTimeout(() => $("nameDialogInput").focus(), 80);
}
function saveNameDialog() {
  const name = $("nameDialogInput").value.trim(); if (!name) return;
  if (nameDialogMode === "rename") {
    const list = currentList(); if (list) list.name = name;
    saveData(); renderProducts(); renderLists();
  } else {
    data.lists.push({ id: uid(), name, products: [] });
    saveData(); renderLists(); toast("Dodano nową listę");
  }
  $("nameDialog").close();
}
function renameList(id) {
  const list = data.lists.find(item => item.id === id); if (!list) return;
  currentListId = id; openNameDialog("rename", list.name);
}
function renderCategories() {
  const container = $("categoryList"); container.innerHTML = "";
  DEFAULT_CATEGORIES.forEach(category => {
    const item = document.createElement("div"); item.className = "category-item";
    item.innerHTML = `<span>${escapeHTML(category)}</span><span>Domyślna</span>`; container.appendChild(item);
  });
  data.customCategories.forEach((category, index) => {
    const item = document.createElement("div"); item.className = "category-item";
    item.innerHTML = `<span>${escapeHTML(category)}</span><button aria-label="Usuń kategorię">Usuń</button>`;
    item.querySelector("button").addEventListener("click", () => {
      data.customCategories.splice(index, 1); saveData(); renderCategories();
    });
    container.appendChild(item);
  });
}
function addCategory() {
  const input = $("categoryInput"), value = input.value.trim();
  if (!value) return;
  if (allCategories().some(c => c.toLocaleLowerCase("pl") === value.toLocaleLowerCase("pl"))) { toast("Taka kategoria już istnieje"); return; }
  data.customCategories.push(value); input.value = ""; saveData(); renderCategories(); toast("Dodano kategorię");
}

$("addListBtn").addEventListener("click", () => openNameDialog("add"));
$("nameDialogSave").addEventListener("click", event => { event.preventDefault(); saveNameDialog(); });
$("nameForm").addEventListener("submit", event => { event.preventDefault(); saveNameDialog(); });
$("backBtn").addEventListener("click", () => { renderLists(); showView("listsView"); });
$("addProductBtn").addEventListener("click", addProduct);
$("productInput").addEventListener("keydown", event => { if (event.key === "Enter") addProduct(); });
$("sortSelect").addEventListener("change", renderProducts);
$("clearCheckedBtn").addEventListener("click", () => {
  const list = currentList(); if (!list) return;
  list.products = list.products.filter(product => !product.checked); saveData(); renderProducts(); toast("Usunięto odhaczone produkty");
});
$("renameListBtn").addEventListener("click", () => { const list = currentList(); if (list) openNameDialog("rename", list.name); });
$("settingsBtn").addEventListener("click", () => { previousView = currentListId ? "detailView" : "listsView"; renderCategories(); showView("categoriesView"); });
$("categoriesBackBtn").addEventListener("click", () => { showView(previousView); if (previousView === "detailView") renderProducts(); });
$("addCategoryBtn").addEventListener("click", addCategory);
$("categoryInput").addEventListener("keydown", event => { if (event.key === "Enter") addCategory(); });
$("saveProductEdit").addEventListener("click", event => { event.preventDefault(); saveProductEdit(); });
$("productForm").addEventListener("submit", event => { event.preventDefault(); saveProductEdit(); });
$("deleteProductBtn").addEventListener("click", deleteProduct);
$("moveProductUp").addEventListener("click", () => moveEditedProduct(-1));
$("moveProductDown").addEventListener("click", () => moveEditedProduct(1));

renderLists();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
}
