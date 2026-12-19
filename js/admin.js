import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { ref, onValue, push, set, update, remove } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

const state = {
  user: null,
  labels: [],
  albums: [],
  activeType: "labels",
  editingId: null
};

const dashboard = document.querySelector("#admin-dashboard");
const dialog = document.querySelector("#record-dialog");
const formFields = document.querySelector("#form-fields");
const form = document.querySelector("#record-form");
const validationMessage = document.querySelector("#validation-message");

// Wait for Firebase to confirm the session before exposing dashboard content.
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }
  state.user = user;
  document.querySelector("#signed-in-email").textContent = user.email || "Signed in";
  document.querySelector("#auth-wait").hidden = true;
  dashboard.hidden = false;
  listenToRecords();
});

function listenToRecords() {
  onValue(ref(db, "labels"), (snapshot) => {
    state.labels = Object.values(snapshot.val() || {});
    renderLabels();
    populateLabelOptions();
    renderAlbums();
  }, (error) => showNotice("labels", `Couldn't load labels: ${error.message}`));

  onValue(ref(db, "albums"), (snapshot) => {
    state.albums = Object.values(snapshot.val() || {});
    renderAlbums();
    renderLabels();
  }, (error) => showNotice("albums", `Couldn't load albums: ${error.message}`));
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function safeImageSource(value) {
  const source = String(value || "").trim();
  if (/^https?:\/\//i.test(source)) return source;
  if (/^[a-z][a-z0-9+.-]*:/i.test(source) || source.startsWith("/") || source.startsWith("//")) return "";
  return source;
}

function makeThumbnail(source, name) {
  const wrapper = el("span", "admin-thumb-wrap");
  const safeSource = safeImageSource(source);
  if (!safeSource) {
    wrapper.append(el("span", "admin-thumb-empty", "♫"));
    return wrapper;
  }
  const image = el("img", "admin-thumb");
  image.src = safeSource;
  image.alt = `${name || "Record"} thumbnail`;
  image.loading = "lazy";
  image.addEventListener("error", () => wrapper.replaceChildren(el("span", "admin-thumb-empty", "♫")), { once: true });
  wrapper.append(image);
  return wrapper;
}

function makeActionButton(text, action, id, type) {
  const button = el("button", `table-action action-${action}`, text);
  button.type = "button";
  button.addEventListener("click", () => {
    if (action === "edit") openForm(type, id);
    else deleteRecord(type, id);
  });
  return button;
}

function makeActions(id, type) {
  const actions = el("div", "table-actions");
  actions.append(makeActionButton("Edit", "edit", id, type));
  actions.append(makeActionButton("Delete", "delete", id, type));
  return actions;
}

function addCell(row, label, content, className) {
  const cell = el("td", className || "");
  cell.dataset.label = label;
  if (content instanceof Node) cell.append(content);
  else cell.textContent = content;
  row.append(cell);
}

function labelName(id) {
  const label = state.labels.find((item) => item.id === id);
  return label && label.name ? label.name : "Unknown label";
}

function renderLabels() {
  const list = document.querySelector("#labels-list");
  const empty = document.querySelector("#labels-empty");
  list.replaceChildren();
  const labels = state.labels.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  empty.hidden = labels.length !== 0;
  labels.forEach((label) => {
    const row = document.createElement("tr");
    addCell(row, "Label", label.name || "Unnamed label", "table-primary");
    addCell(row, "Website", label.url || "—");
    addCell(row, "Picture", makeThumbnail(label.picture, label.name));
    addCell(row, "Actions", makeActions(label.id, "labels"));
    list.append(row);
  });
}

function renderAlbums() {
  const list = document.querySelector("#albums-list");
  const empty = document.querySelector("#albums-empty");
  list.replaceChildren();
  const albums = state.albums.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  empty.hidden = albums.length !== 0;
  albums.forEach((album) => {
    const row = document.createElement("tr");
    addCell(row, "Album", album.name || "Untitled album", "table-primary");
    addCell(row, "Artist / year", `${album.artist || "Artist unknown"} · ${album.release_year || "Year unknown"}`);
    addCell(row, "Label", labelName(album.label_id));
    addCell(row, "Price / status", `$${Number(album.price || 0).toFixed(2)}${album.sold === true ? " · Sold" : ""}`);
    addCell(row, "Picture", makeThumbnail(album.picture, album.name));
    addCell(row, "Actions", makeActions(album.id, "albums"));
    list.append(row);
  });
}

function populateLabelOptions(selectedId) {
  const select = formFields.querySelector('[name="label_id"]');
  if (!select) return;
  const currentValue = selectedId || select.value;
  select.replaceChildren();
  select.append(new Option("Choose a label", ""));
  state.labels.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))).forEach((label) => {
    select.append(new Option(label.name || "Unnamed label", label.id));
  });
  select.value = currentValue;
}

function addTextField(name, label, value, options = {}) {
  const wrapper = el("div", `form-field${options.wide ? " form-field-wide" : ""}`);
  const controlId = `field-${name}`;
  const fieldLabel = el("label", "field-label", label);
  fieldLabel.htmlFor = controlId;
  let input;
  if (options.type === "select") {
    input = document.createElement("select");
    input.append(new Option("Choose a label", ""));
  } else if (options.type === "checkbox") {
    input = document.createElement("input");
    input.type = "checkbox";
    input.checked = value === true;
  } else {
    input = document.createElement("input");
    input.type = options.type || "text";
    if (options.type === "number") {
      input.step = options.step || "1";
      if (options.min !== undefined) input.min = String(options.min);
    }
    input.value = value === undefined || value === null ? "" : String(value);
    if (options.placeholder) input.placeholder = options.placeholder;
  }
  input.id = controlId;
  input.name = name;
  if (options.type === "checkbox") {
    const checkboxLine = el("label", "checkbox-line");
    checkboxLine.append(input, el("span", "", label));
    wrapper.append(checkboxLine);
  } else {
    wrapper.append(fieldLabel, input);
  }
  if (name === "picture") {
    const preview = el("div", "preview-area");
    preview.id = "picture-preview";
    updateImagePreview(preview, value);
    input.addEventListener("input", () => updateImagePreview(preview, input.value));
    wrapper.append(preview);
  }
  return wrapper;
}

function updateImagePreview(preview, value) {
  preview.replaceChildren();
  const source = safeImageSource(value);
  if (!source) {
    preview.append(el("span", "preview-empty", "Image preview"));
    return;
  }
  const image = el("img", "image-preview");
  image.src = source;
  image.alt = "Picture preview";
  image.addEventListener("error", () => preview.replaceChildren(el("span", "preview-empty", "Image could not be loaded")), { once: true });
  preview.append(image);
}

function openForm(type, id = null) {
  state.activeType = type;
  state.editingId = id;
  validationMessage.textContent = "";
  formFields.replaceChildren();
  const record = id ? (type === "labels" ? state.labels : state.albums).find((item) => item.id === id) || {} : {};
  const isLabel = type === "labels";
  document.querySelector("#form-kind").textContent = isLabel ? "Label" : "Album";
  document.querySelector("#form-title").textContent = id ? `Edit ${isLabel ? "label" : "album"}` : `Add ${isLabel ? "a label" : "an album"}`;

  if (isLabel) {
    formFields.append(addTextField("name", "Name *", record.name));
    formFields.append(addTextField("url", "Website URL", record.url, { placeholder: "columbiarecords.com" }));
    formFields.append(addTextField("picture", "Logo picture URL or relative path", record.picture, { wide: true }));
  } else {
    formFields.append(addTextField("name", "Album name *", record.name));
    formFields.append(addTextField("artist", "Artist", record.artist));
    formFields.append(addTextField("genre", "Genre", record.genre));
    formFields.append(addTextField("release_year", "Release year *", record.release_year, { type: "number", min: 1900 }));
    formFields.append(addTextField("price", "Price", record.price, { type: "number", min: 0, step: "0.01" }));
    formFields.append(addTextField("condition", "Condition", record.condition));
    formFields.append(addTextField("url", "Album URL", record.url, { placeholder: "example.com/record" }));
    formFields.append(addTextField("label_id", "Label *", record.label_id, { type: "select" }));
    formFields.append(addTextField("picture", "Cover picture URL or relative path", record.picture, { wide: true }));
    formFields.append(addTextField("sold", "Sold out", record.sold, { type: "checkbox", wide: true }));
    populateLabelOptions(record.label_id);
  }
  dialog.showModal();
  const firstInput = formFields.querySelector("input, select");
  if (firstInput) firstInput.focus();
}

function readFormValues(type) {
  const values = {};
  for (const input of formFields.querySelectorAll("input, select")) {
    if (input.type === "checkbox") values[input.name] = input.checked;
    else if (input.type === "number") values[input.name] = input.value === "" ? "" : Number(input.value);
    else values[input.name] = input.value.trim();
  }
  if (type === "albums") {
    values.release_year = values.release_year === "" ? "" : Number(values.release_year);
    values.price = values.price === "" ? 0 : Number(values.price);
  }
  return values;
}

function validateRecord(type, values) {
  if (!values.name) return "Name is required.";
  if (type === "albums") {
    if (!values.release_year) return "Release year is required.";
    if (!values.label_id) return "Choose a label for this album.";
  }
  return "";
}

async function saveRecord(event) {
  event.preventDefault();
  validationMessage.textContent = "";
  const values = readFormValues(state.activeType);
  const validationError = validateRecord(state.activeType, values);
  if (validationError) {
    validationMessage.textContent = validationError;
    return;
  }

  const saveButton = document.querySelector("#save-record");
  saveButton.disabled = true;
  try {
    const collectionRef = ref(db, state.activeType);
    if (state.editingId) {
      await update(ref(db, `${state.activeType}/${state.editingId}`), values);
      showNotice(state.activeType, "Changes saved.");
    } else {
      const newRecordRef = push(collectionRef);
      await set(newRecordRef, { ...values, id: newRecordRef.key });
      showNotice(state.activeType, "Record added.");
    }
    dialog.close();
  } catch (error) {
    validationMessage.textContent = `Save failed: ${error.message}`;
  } finally {
    saveButton.disabled = false;
  }
}

async function deleteRecord(type, id) {
  const record = (type === "labels" ? state.labels : state.albums).find((item) => item.id === id);
  if (!record) return;
  if (type === "labels" && state.albums.some((album) => album.label_id === id)) {
    showNotice(type, `Can't delete “${record.name || "this label"}” while albums still use it.`);
    return;
  }
  if (!window.confirm(`Delete “${record.name || "this record"}”? This cannot be undone.`)) return;
  try {
    await remove(ref(db, `${type}/${id}`));
    showNotice(type, "Record deleted.");
  } catch (error) {
    showNotice(type, `Delete failed: ${error.message}`);
  }
}

function showNotice(type, text) {
  const notice = document.querySelector(`#${type}-notice`);
  notice.textContent = text;
  notice.classList.add("is-visible");
  window.setTimeout(() => {
    if (notice.textContent === text) {
      notice.textContent = "";
      notice.classList.remove("is-visible");
    }
  }, 6000);
}

function selectTab(type) {
  state.activeType = type;
  const labelsActive = type === "labels";
  document.querySelector("#labels-tab").classList.toggle("is-active", labelsActive);
  document.querySelector("#labels-tab").setAttribute("aria-selected", String(labelsActive));
  document.querySelector("#albums-tab").classList.toggle("is-active", !labelsActive);
  document.querySelector("#albums-tab").setAttribute("aria-selected", String(!labelsActive));
  document.querySelector("#labels-panel").hidden = !labelsActive;
  document.querySelector("#albums-panel").hidden = labelsActive;
}

document.querySelector("#labels-tab").addEventListener("click", () => selectTab("labels"));
document.querySelector("#albums-tab").addEventListener("click", () => selectTab("albums"));
document.querySelector("#add-label").addEventListener("click", () => openForm("labels"));
document.querySelector("#add-album").addEventListener("click", () => openForm("albums"));
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-form").addEventListener("click", () => dialog.close());
form.addEventListener("submit", saveRecord);
document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.href = "login.html";
  } catch (error) {
    showNotice(state.activeType, `Couldn't log out: ${error.message}`);
  }
});
