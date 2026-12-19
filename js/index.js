import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const state = {
  albums: [],
  labels: [],
  labelFilter: "all",
  decadeFilter: "all",
  search: "",
  sort: "newest",
  pageSize: 8,
  albumsLoaded: false,
  labelsLoaded: false,
  error: ""
};

const elements = {
  grid: document.querySelector("#album-grid"),
  chips: document.querySelector("#filter-chips"),
  count: document.querySelector("#record-count"),
  search: document.querySelector("#search-input"),
  sort: document.querySelector("#sort-select"),
  error: document.querySelector("#catalog-error"),
  empty: document.querySelector("#empty-state"),
  clear: document.querySelector("#clear-filters"),
  more: document.querySelector("#load-more")
};

// Keep the public header link aligned with the current staff sign-in state.
onAuthStateChanged(auth, (user) => {
  const authLink = document.querySelector("#store-auth-link");
  authLink.href = user ? "admin.html" : "login.html";
  authLink.replaceChildren(document.createTextNode(user ? "Admin " : "Login "));
  const arrow = makeElement("span", "", "↗");
  arrow.setAttribute("aria-hidden", "true");
  authLink.append(arrow);
  authLink.setAttribute("aria-label", user ? "Open admin dashboard" : "Log in");
});

// Subscribe to both catalog collections so the public crate stays current.
function listenToCatalog() {
  onValue(ref(db, "labels"), (snapshot) => {
    state.labels = Object.values(snapshot.val() || {});
    state.labelsLoaded = true;
    render();
  }, handleReadError);

  onValue(ref(db, "albums"), (snapshot) => {
    state.albums = Object.values(snapshot.val() || {});
    state.albumsLoaded = true;
    render();
  }, handleReadError);
}

function handleReadError(error) {
  state.error = `We couldn't load the crate. ${error.message || "Please check your connection and try again."}`;
  render();
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeChip(label, value, group, active) {
  const button = makeElement("button", `filter-chip${active ? " is-active" : ""}`, label);
  button.type = "button";
  button.setAttribute("aria-pressed", String(active));
  button.addEventListener("click", () => {
    if (group === "decade") {
      state.decadeFilter = value;
    } else {
      state.labelFilter = value;
    }
    state.pageSize = 8;
    render();
  });
  return button;
}

function makeLabelRadio(label, value, active) {
  const chip = makeElement("label", `filter-radio-chip${active ? " is-active" : ""}`);
  const radio = makeElement("input", "filter-radio-input");
  radio.type = "radio";
  radio.name = "label-filter";
  radio.value = value;
  radio.checked = active;
  const text = makeElement("span", "filter-radio-text", label);
  chip.append(radio, text);
  radio.addEventListener("change", () => {
    if (!radio.checked) return;
    state.labelFilter = value;
    if (value === "all") state.decadeFilter = "all";
    state.pageSize = 8;
    render();
    const selectedRadio = Array.from(elements.chips.querySelectorAll('input[name="label-filter"]'))
      .find((option) => option.value === value);
    if (selectedRadio) selectedRadio.focus();
  });
  return chip;
}

function renderChips() {
  elements.chips.replaceChildren();
  elements.chips.append(makeChip("All decades", "all", "decade", state.decadeFilter === "all"));
  elements.chips.append(makeChip("1970s", "1970s", "decade", state.decadeFilter === "1970s"));
  elements.chips.append(makeChip("1980s", "1980s", "decade", state.decadeFilter === "1980s"));
  const labelOptions = makeElement("fieldset", "label-filter-options");
  labelOptions.append(makeElement("legend", "visually-hidden", "Filter by record label"));
  labelOptions.append(makeLabelRadio("All records", "all", state.labelFilter === "all"));
  state.labels
    .slice()
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
    .forEach((label) => labelOptions.append(makeLabelRadio(label.name || "Unnamed label", label.id, state.labelFilter === label.id)));
  elements.chips.append(labelOptions);
}

function getFilteredAlbums() {
  const search = state.search.trim().toLocaleLowerCase();
  const filtered = state.albums.filter((album) => {
    const year = Number(album.release_year);
    const matchesDecade = state.decadeFilter === "all"
      || (state.decadeFilter === "1970s" && year >= 1970 && year <= 1979)
      || (state.decadeFilter === "1980s" && year >= 1980 && year <= 1989);
    const matchesLabel = state.labelFilter === "all" || album.label_id === state.labelFilter;
    const matchesSearch = !search || `${album.name || ""} ${album.artist || ""}`.toLocaleLowerCase().includes(search);
    return matchesDecade && matchesLabel && matchesSearch;
  });

  filtered.sort((a, b) => {
    if (state.sort === "oldest") return numberOrZero(a.release_year) - numberOrZero(b.release_year);
    if (state.sort === "name") return String(a.name || "").localeCompare(String(b.name || ""));
    if (state.sort === "price") return numberOrZero(a.price) - numberOrZero(b.price);
    return numberOrZero(b.release_year) - numberOrZero(a.release_year);
  });
  return filtered;
}

function numberOrZero(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function getLabelName(id) {
  const label = state.labels.find((item) => item.id === id);
  return label && label.name ? label.name : "Unknown label";
}

function makePlaceholder() {
  const placeholder = makeElement("div", "cover-placeholder");
  placeholder.setAttribute("role", "img");
  placeholder.setAttribute("aria-label", "No cover art yet");
  placeholder.append(makeElement("span", "placeholder-record", "♫"));
  placeholder.append(makeElement("span", "placeholder-copy", "No cover art yet"));
  return placeholder;
}

function safeImageSource(value) {
  const source = String(value || "").trim();
  if (!source) return "";
  if (/^https?:\/\//i.test(source)) return source;
  if (/^[a-z][a-z0-9+.-]*:/i.test(source) || source.startsWith("/") || source.startsWith("//")) return "";
  return source;
}

function safeLink(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^(?:https?:)?\/\//i.test(url)) return url.startsWith("//") ? `https:${url}` : url;
  if (/^(?:\.{0,2}\/|#)/.test(url)) return url;
  return `https://${url}`;
}

function makeCover(album) {
  const cover = makeElement("div", "album-cover");
  const source = safeImageSource(album.picture);
  if (source) {
    const image = makeElement("img", "cover-image");
    image.src = source;
    image.alt = `${album.name || "Album"} cover art`;
    image.loading = "lazy";
    image.addEventListener("error", () => cover.replaceChildren(makePlaceholder()), { once: true });
    cover.append(image);
  } else {
    cover.append(makePlaceholder());
  }
  if (album.sold === true) {
    cover.append(makeElement("div", "sold-overlay"));
    cover.append(makeElement("span", "sold-badge", "Sold out"));
  }
  return cover;
}

function makeAlbumCard(album) {
  const card = makeElement("article", "album-card");
  card.append(makeCover(album));
  const details = makeElement("div", "album-details");
  const pills = makeElement("div", "album-pills");
  pills.append(makeElement("span", "year-pill", album.release_year ? String(album.release_year) : "Year unknown"));
  if (album.condition) pills.append(makeElement("span", "condition-pill", album.condition));
  details.append(pills);

  const title = makeElement("h3", "album-name", album.name || "Untitled album");
  title.title = album.name || "Untitled album";
  details.append(title);
  details.append(makeElement("p", "album-artist", album.artist || "Artist unknown"));
  details.append(makeElement("p", "album-label", getLabelName(album.label_id)));

  const bottom = makeElement("div", "album-bottom");
  const price = numberOrZero(album.price);
  bottom.append(makeElement("p", "album-price", `$${price.toFixed(2)}`));
  const href = safeLink(album.url);
  if (href) {
    const link = makeElement("a", "album-link", "Details ↗");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `More details for ${album.name || "this album"}`);
    bottom.append(link);
  }
  details.append(bottom);
  card.append(details);
  return card;
}

function renderSkeletons() {
  elements.grid.replaceChildren();
  for (let index = 0; index < 8; index += 1) {
    const skeleton = makeElement("div", "skeleton-card");
    skeleton.setAttribute("aria-hidden", "true");
    skeleton.append(makeElement("div", "skeleton-cover"));
    skeleton.append(makeElement("div", "skeleton-line skeleton-short"));
    skeleton.append(makeElement("div", "skeleton-line"));
    skeleton.append(makeElement("div", "skeleton-line skeleton-medium"));
    elements.grid.append(skeleton);
  }
}

function render() {
  elements.error.hidden = !state.error;
  elements.error.textContent = state.error;
  if (!state.albumsLoaded || !state.labelsLoaded) {
    elements.count.textContent = "Loading records…";
    renderSkeletons();
    elements.empty.hidden = true;
    elements.more.hidden = true;
    return;
  }

  renderChips();
  const filtered = getFilteredAlbums();
  const visible = filtered.slice(0, state.pageSize);
  elements.count.textContent = `Showing ${visible.length} of ${filtered.length} records`;
  elements.grid.replaceChildren(...visible.map(makeAlbumCard));
  elements.empty.hidden = filtered.length !== 0;
  const remaining = filtered.length - visible.length;
  elements.more.hidden = remaining <= 0;
  if (remaining > 0) {
    const nextBatchSize = Math.min(8, remaining);
    const recordLabel = nextBatchSize === 1 ? "record" : "records";
    elements.more.textContent = `Load ${nextBatchSize} more ${recordLabel}`;
  }
}

// Wire catalog controls and initial subscriptions.
elements.search.addEventListener("input", () => {
  state.search = elements.search.value;
  state.pageSize = 8;
  render();
});
elements.sort.addEventListener("change", () => {
  state.sort = elements.sort.value;
  render();
});
elements.more.addEventListener("click", () => {
  state.pageSize += 8;
  render();
});
elements.clear.addEventListener("click", () => {
  state.decadeFilter = "all";
  state.labelFilter = "all";
  state.search = "";
  state.pageSize = 8;
  elements.search.value = "";
  render();
});
document.querySelector("#current-year").textContent = String(new Date().getFullYear());
listenToCatalog();
