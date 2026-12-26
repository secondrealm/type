"use strict";

const formats = {
  square: [1080, 1080],
  portrait: [1080, 1920],
  landscape: [1920, 1080],
};

const commonGlyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 \u00a0\n";
const typefaces = {
  block: {
    family: "BlockText",
    stack: '"BlockText"',
    glyphs: new Set(commonGlyphs + "!\"#$%&'()*+,-./:;<=>?@[\\]_|×–—‘’“”•…−"),
  },
  alpha: {
    family: "AlphaRealm Handrawn",
    stack: '"AlphaRealm Handrawn"',
    glyphs: new Set(commonGlyphs + "!\"#$%&'()*+,-./:;=?@[\\]^_{|}~«»–—"),
  },
  helpMenuInk: {
    family: "Help Menu Ink Black",
    stack: '"Help Menu Ink Black"',
    // Printable ASCII, Latin-1, Latin Extended-A and the remaining mapped glyphs.
    glyphs: new Set([
      ...Array.from({ length: 95 }, (_, i) => String.fromCodePoint(32 + i)),
      ...Array.from({ length: 224 }, (_, i) => String.fromCodePoint(160 + i)),
      "\n", ..."ƒȘșȚțȷˇ˘˙˚˛˝ẀẁẂẃẄẅẞỲỳ‐‑‒–—‘’‚“”„†‡•…‰′″‹›⁄⁰⁴⁵⁶⁷⁸⁹€™←↑→↓−∞≠≤≥ﬁﬂ",
    ]),
  },
  arial: { family: "Arial", stack: "Arial, sans-serif" },
  times: { family: "Times New Roman", stack: '"Times New Roman", serif' },
};
const defaultInk = primitives.find(({ id }) => id === "PRIM34");

const editor = document.querySelector("#editor");
const poem = document.querySelector("#poem");
const size = document.querySelector("#size");
const spacing = document.querySelector("#spacing");
const leading = document.querySelector("#leading");
const paddingAll = document.querySelector("#paddingAll");
const paddingFields = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]
  .map((id) => document.getElementById(id));
const highlightPaddingField = document.querySelector("#highlight-padding-field");
const typeFields = [size, spacing, leading];
const numericFields = [...typeFields, ...paddingFields, paddingAll];
const typeScope = document.querySelector("#type-scope");
const flipButtons = [...document.querySelectorAll("[data-flip]")];
const typography = document.querySelector("#typography");
const canvas = document.querySelector("#art");
const context = canvas.getContext("2d");
const dimensions = document.querySelector("#dimensions");
const download = document.querySelector("#download");
const clearAllButton = document.querySelector("#clear-all");
const undoButton = document.querySelector("#undo");
const redoButton = document.querySelector("#redo");
const status = document.querySelector("#status");
const palette = document.querySelector("#palette");
const paletteTitle = document.querySelector("#palette-title");
const search = document.querySelector("#search");
const collection = document.querySelector("#collection");
const swatches = document.querySelector("#swatches");
const emptyPalette = document.querySelector("#empty-palette");
const backgroundLayer = document.querySelector("#background-layer");
const colorUsage = document.querySelector("#color-usage");
const pickColor = document.querySelector("#pick-color");
const clearColor = document.querySelector("#clear-color");
const paperDefault = primitives.find(({ id }) => id === "PRIM1");
const layerList = document.querySelector("#layer-list");
const layerHelp = document.querySelector("#layer-help");
const layerFeedback = document.querySelector("#layer-feedback");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const stage = document.querySelector(".stage");
const textDecoration = document.querySelector("#text-decoration");
const decorationClip = document.querySelector("#text-decoration-clip");
const editText = document.querySelector("#edit-text");
const canvasHelp = document.querySelector("#canvas-help");
const transformBox = document.querySelector("#transform-box");
const centerGuides = document.querySelector("#center-guides");
const horizontalGuide = document.querySelector("#guide-horizontal");
const verticalGuide = document.querySelector("#guide-vertical");
const layers = [];
let nextLayerId = 1;
let activeLayer;
let backgroundSelected = false;
let paper = paperDefault;
let editingRange;
let drag;
let layerDrag;
let suppressLayerClick = false;
let editing = false;
let boxVisible = false;
let preferredRow;
let lastTextTap;
let positions = new Map();
let compositionFit = identityFit;
let manualFit = null;
const loadedFonts = new Map();

let paletteTarget;
let frame = 0;
let ready = false;
let exporting = false;

function supportsGlyph(typeface, value) {
  if (typeface.glyphs) return typeface.glyphs.has(value);
  return value === "\n" || !/[\u0000-\u001f\u007f-\u009f]/u.test(value);
}

function loadFont(typeface) {
  if (!typeface.glyphs) return Promise.resolve();
  if (!loadedFonts.has(typeface)) {
    const loading = document.fonts.load(`400 64px "${typeface.family}"`).then((faces) => {
      if (!faces.length) throw new Error();
    }).catch((error) => {
      loadedFonts.delete(typeface);
      throw error;
    });
    loadedFonts.set(typeface, loading);
  }
  return loadedFonts.get(typeface);
}

function updateDownload() {
  download.disabled = exporting || !ready;
}

async function render() {
  const revision = ++frame;
  const [width, height] = formats[editor.elements.format.value];
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  dimensions.textContent = `${width} × ${height} px`;
  canvas.style.setProperty("--ratio", width / height);
  const notices = [];
  const visible = [];
  let unsupported = false;
  for (const layer of layers) {
    const baseFont = typefaces[layer.font];
    const fonts = new Set([baseFont]);
    const glyphs = [];
    let offset = 0;
    for (const value of layer.text) {
      const typeface = typefaces[styleAt(layer, offset, "font")];
      if (supportsGlyph(typeface, value)) {
        fonts.add(typeface);
        glyphs.push({
          value, offset, family: typeface.stack,
          color: styleAt(layer, offset, "ink"), highlight: styleAt(layer, offset, "highlight"),
          size: styleAt(layer, offset, "size"), spacing: styleAt(layer, offset, "spacing"),
          padding: paddingFields.map(({ id }) => styleAt(layer, offset, id)),
          flipX: styleAt(layer, offset, "flipX"), flipY: styleAt(layer, offset, "flipY"),
        });
      } else unsupported = true;
      offset += value.length;
    }
    const hasText = glyphs.some(({ value }) => value.trim());
    if (hasText || (editing && layer === activeLayer)) visible.push({ layer, baseFont, fonts, glyphs, hasText });
  }
  const drawnLayers = visible.filter(({ hasText }) => hasText).length;
  canvas.setAttribute("aria-label", `Poem canvas, ${drawnLayers} visible text ${drawnLayers === 1 ? "layer" : "layers"}`);
  ready = false;
  updateDownload();

  const fonts = await Promise.allSettled(visible.map(({ fonts }) => Promise.all([...fonts].map(loadFont))));
  if (revision !== frame) return;
  context.fillStyle = paper.hex;
  context.fillRect(0, 0, width, height);
  positions = new Map();
  visible.forEach(({ layer, baseFont, glyphs }, index) => {
    if (fonts[index].status === "fulfilled") {
      positions.set(layer, layoutLayer(context, layer, glyphs, width, height, baseFont.stack));
    }
  });

  const drawings = [...positions.values()];
  const bounds = drawings.map((drawing) => drawing.bounds).filter(Boolean);
  compositionFit = drag?.fit ?? manualFit ?? fitArtwork(bounds, width, height);
  const { scale, x, y } = compositionFit;
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  drawings.forEach((drawing) => drawing.paint());
  context.restore();

  if (unsupported) notices.push("Unsupported characters are omitted.");
  const overflow = bounds.some((box) => box.left * scale + x < -1 || box.right * scale + x > width + 1
    || box.top * scale + y < -1 || box.bottom * scale + y > height + 1);
  if (overflow && !drag?.moving) notices.push("Some text extends past the canvas and will be cropped.");
  const fontError = fonts.some(({ status }) => status === "rejected");
  if (fontError) notices.push("A typeface couldn’t load. Try selecting it again.");
  ready = drawnLayers > 0 && !fontError;
  status.textContent = notices.join(" ");
  updateDownload();
  updateOutline();
  updateTextDecoration();
}

function updateCenterGuides(x, y) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const movingLayer = drag?.moving && drag.layer === activeLayer && !drag.handle && !drag.selecting;
  const showHorizontal = movingLayer && Math.abs(y - height / 2) <= 5;
  const showVertical = movingLayer && Math.abs(x - width / 2) <= 5;
  centerGuides.hidden = !showHorizontal && !showVertical;
  horizontalGuide.hidden = !showHorizontal;
  verticalGuide.hidden = !showVertical;
  if (!centerGuides.hidden) {
    Object.assign(centerGuides.style, {
      left: `${canvas.offsetLeft}px`, top: `${canvas.offsetTop}px`, width: `${width}px`, height: `${height}px`,
    });
  }
}

function updateOutline() {
  const frame = positions.get(activeLayer)?.frame;
  const show = Boolean(boxVisible && frame && activeLayer && !backgroundSelected && !editing);
  transformBox.hidden = !show;
  if (!show) {
    updateCenterGuides();
    return;
  }
  const scaleX = canvas.clientWidth / canvas.width;
  const scaleY = canvas.clientHeight / canvas.height;
  const visual = (activeLayer.scale || 1) * compositionFit.scale;
  const pad = 8;
  const cx = (frame.left + frame.right) / 2;
  const cy = (frame.top + frame.bottom) / 2;
  const centerX = (cx * compositionFit.scale + compositionFit.x) * scaleX;
  const centerY = (cy * compositionFit.scale + compositionFit.y) * scaleY;
  updateCenterGuides(centerX, centerY);
  transformBox.style.left = `${canvas.offsetLeft + centerX}px`;
  transformBox.style.top = `${canvas.offsetTop + centerY}px`;
  transformBox.style.width = `${Math.max(18, (frame.right - frame.left) * scaleX * visual + pad * 2)}px`;
  transformBox.style.height = `${Math.max(18, (frame.bottom - frame.top) * scaleY * visual + pad * 2)}px`;
  transformBox.style.transform = `translate(-50%, -50%) rotate(${activeLayer.rotation || 0}rad)`;
  const cursors = ["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"];
  const step = Math.round(((((activeLayer.rotation || 0) * 180 / Math.PI) % 180) + 180) % 180 / 45) % 4;
  for (const handle of transformBox.querySelectorAll("[data-corner]")) {
    const base = handle.dataset.corner === "ne" || handle.dataset.corner === "sw" ? 2 : 0;
    handle.style.cursor = cursors[(base + step) % 4];
  }
}

function updateColors() {
  backgroundLayer.querySelector(".chip").style.setProperty("--color", paper.hex);
  updateSelectionActions();
  updateLayers();
  render();
}

function styleAt(layer, offset, purpose) {
  const value = layer.letterStyles[offset]?.[purpose];
  return value === undefined ? layer[purpose] : value;
}

function textSelection() {
  const start = poem.selectionStart;
  const end = poem.selectionEnd;
  return editing && start !== end ? { start, end } : null;
}

function colorTarget() {
  if (backgroundSelected) return { purpose: "paper" };
  return { layer: activeLayer, purpose: editor.elements["color-usage"].value, range: textSelection() };
}

function targetColor({ layer, purpose, range }) {
  if (purpose === "paper") return paper;
  if (!range) return layer[purpose];
  const first = styleAt(layer, range.start, purpose);
  for (let offset = range.start + 1; offset < range.end; offset++) {
    if (styleAt(layer, offset, purpose)?.hex !== first?.hex) return undefined;
  }
  return first;
}

function targetLabel({ purpose, range }) {
  if (purpose === "paper") return "Background color";
  if (purpose === "highlight") return range ? "Selection highlight" : "Highlight";
  return range ? "Selection color" : "Text color";
}

function applyColor({ layer, purpose, range }, color) {
  editDocument(() => {
    if (purpose === "paper") paper = color;
    else if (!range) layer[purpose] = color;
    else {
      for (let offset = range.start; offset < range.end; offset++) {
        const style = layer.letterStyles[offset] ?? {};
        if (color === undefined) delete style[purpose];
        else style[purpose] = color;
        layer.letterStyles[offset] = style;
      }
    }
    updateColors();
  });
}

function showSwatches() {
  const query = search.value.trim().toLowerCase();
  const current = targetColor(paletteTarget);
  const results = primitives.filter((color) =>
    (!collection.value || color.palette === collection.value)
    && `${color.name} ${color.hex} ${color.id} ${color.palette}`.toLowerCase().includes(query));
  swatches.replaceChildren(...results.map((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.dataset.id = color.id;
    button.title = color.palette ? `${color.id} · ${color.palette}` : color.name;
    button.setAttribute("aria-pressed", String(current?.id === color.id));
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.style.setProperty("--color", color.hex);
    const name = document.createElement("strong");
    name.textContent = color.name;
    const hex = document.createElement("small");
    hex.textContent = color.hex;
    button.append(chip, name, hex);
    return button;
  }));
  emptyPalette.hidden = results.length > 0;
}

for (const name of [...new Set(primitives.map((color) => color.palette))].sort()) {
  collection.add(new Option(name, name));
}

function openPalette() {
  paletteTarget = colorTarget();
  const title = { paper: "Background", highlight: "Highlight", ink: "Text" }[paletteTarget.purpose];
  paletteTitle.textContent = `Color Picker - ${title}`;
  search.value = "";
  collection.value = "";
  showSwatches();
  palette.showModal();
}

pickColor.addEventListener("click", openPalette);
colorUsage.addEventListener("change", updateSelectionActions);
document.querySelector("#close-palette").addEventListener("click", () => palette.close());
search.addEventListener("input", showSwatches);
collection.addEventListener("change", showSwatches);
swatches.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;
  const color = primitives.find(({ id }) => id === button.dataset.id);
  applyColor(paletteTarget, color);
  palette.close();
});

function updateSelectionActions() {
  const target = colorTarget();
  const { layer, purpose, range } = target;
  const label = targetLabel(target);
  const color = targetColor(target);
  const name = color === undefined ? "Mixed colors" : color?.name ?? "None";
  const chip = pickColor.querySelector(".chip");
  chip.classList.toggle("mixed", color === undefined);
  chip.classList.toggle("no-color", color === null);
  chip.style.setProperty("--color", color?.hex ?? "");
  pickColor.querySelector("strong").textContent = name;
  pickColor.querySelector("small").textContent = color?.hex ?? label;
  pickColor.setAttribute("aria-label", `${label}, ${name}`);
  clearColor.hidden = purpose === "paper"
    || (purpose === "ink" && (!range || !layer.letterStyles.slice(range.start, range.end).some((style) => style?.ink)))
    || (purpose === "highlight" && color === null);
  clearColor.textContent = purpose === "highlight" ? "Clear highlight" : "Clear color";
  highlightPaddingField.hidden = purpose !== "highlight";
  if (!highlightPaddingField.hidden) syncPaddingFields();
  if (!backgroundSelected) syncSelectionTypography();
  updateTextDecoration();
}

clearColor.addEventListener("click", () => {
  const target = colorTarget();
  applyColor(target, target.purpose === "highlight" ? null : undefined);
  if (editing) poem.focus({ preventScroll: true });
  else pickColor.focus();
});
palette.addEventListener("close", () => {
  if (editing && paletteTarget.purpose !== "paper") poem.focus({ preventScroll: true });
});
for (const event of ["select", "keyup", "focus"]) {
  poem.addEventListener(event, updateSelectionActions);
}
document.addEventListener("selectionchange", () => {
  if (document.activeElement === poem) updateSelectionActions();
});

function setEditing(next, focus = true) {
  if (!next && editing && numericFields.includes(document.activeElement)) {
    document.activeElement.blur();
  }
  if (editing && !next) sealCoalesce();
  editing = next;
  preferredRow = undefined;
  lastTextTap = undefined;
  poem.hidden = !editing;
  stage.classList.toggle("editing", editing);
  editText.textContent = editing ? "Done editing" : "Edit text";
  editText.setAttribute("aria-pressed", String(editing));
  canvasHelp.textContent = editing
    ? "Drag across letters to select them. Click blank space to finish editing."
    : "Click text to select it. Double-click to edit. Drag to move it.";
  if (focus) {
    if (editing) poem.focus({ preventScroll: true });
    else canvas.focus({ preventScroll: true });
  }
  updateSelectionActions();
  render();
}

function updateTextDecoration() {
  textDecoration.replaceChildren();
  if (!editing) return;
  const rows = positions.get(activeLayer)?.rows;
  if (!rows?.length) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scaleX = width / canvas.width;
  const scaleY = height / canvas.height;
  Object.assign(decorationClip.style, {
    left: `${canvas.offsetLeft}px`, top: `${canvas.offsetTop}px`,
    width: `${width}px`, height: `${height}px`,
  });
  const { cx = 0, cy = 0, rotation = 0, scale = 1 } = layerTransform(activeLayer) ?? {};
  const offsetX = (compositionFit.x + cx * (compositionFit.scale - 1)) * scaleX;
  const offsetY = (compositionFit.y + cy * (compositionFit.scale - 1)) * scaleY;
  textDecoration.style.transformOrigin = `${cx * scaleX}px ${cy * scaleY}px`;
  textDecoration.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}rad) scale(${scale * compositionFit.scale})`;
  const start = poem.selectionStart;
  const end = poem.selectionEnd;
  function mark(row, left, right, caret = false) {
    const shape = document.createElement("span");
    shape.className = caret ? "text-caret" : "text-highlight";
    shape.style.left = `${left * scaleX}px`;
    shape.style.top = `${row.top * scaleY}px`;
    shape.style.height = `${Math.max(1, (row.bottom - row.top) * scaleY)}px`;
    if (!caret) shape.style.width = `${Math.max(3, (right - left) * scaleX)}px`;
    textDecoration.append(shape);
  }

  if (start === end) {
    const { row, caret } = locateCaret(rows, start);
    mark(row, caret.x, caret.x, true);
    const caretPoint = screenPoint(activeLayer, caret.x, row.top);
    poem.style.left = `${canvas.offsetLeft + Math.max(0, Math.min(width - 1, caretPoint.x))}px`;
    poem.style.top = `${canvas.offsetTop + Math.max(0, Math.min(height - 16, caretPoint.y))}px`;
    return;
  }

  for (const row of rows) {
    const first = row.carets[0];
    const last = row.carets.at(-1);
    if (end <= first.offset || start > last.offset) continue;
    const left = row.carets.find(({ offset }) => offset >= start) ?? last;
    const right = row.carets.find(({ offset }) => offset >= end) ?? last;
    if (left.offset !== right.offset || end > last.offset) mark(row, left.x, right.x);
  }
}

function locateCaret(rows, offset) {
  const matches = rows.filter((row) => offset >= row.carets[0].offset && offset <= row.carets.at(-1).offset);
  const row = matches.includes(preferredRow) ? preferredRow : matches.at(-1) ?? rows.at(-1);
  return { row, caret: row.carets.find((caret) => caret.offset >= offset) ?? row.carets.at(-1) };
}

function closest(items, distance) {
  return items.reduce((best, item) => distance(item) < distance(best) ? item : best);
}

function layerTransform(layer) {
  const frame = positions.get(layer)?.frame;
  if (!frame) return null;
  return {
    cx: (frame.left + frame.right) / 2,
    cy: (frame.top + frame.bottom) / 2,
    rotation: layer.rotation || 0,
    scale: layer.scale || 1,
  };
}

function localPoint(layer, x, y) {
  const transform = layerTransform(layer);
  if (!transform) return { x, y };
  const dx = x - transform.cx;
  const dy = y - transform.cy;
  const cos = Math.cos(-transform.rotation);
  const sin = Math.sin(-transform.rotation);
  return {
    x: transform.cx + (dx * cos - dy * sin) / transform.scale,
    y: transform.cy + (dx * sin + dy * cos) / transform.scale,
  };
}

function screenPoint(layer, x, y) {
  const transform = layerTransform(layer);
  if (transform) {
    const dx = (x - transform.cx) * transform.scale;
    const dy = (y - transform.cy) * transform.scale;
    const cos = Math.cos(transform.rotation);
    const sin = Math.sin(transform.rotation);
    x = transform.cx + dx * cos - dy * sin;
    y = transform.cy + dx * sin + dy * cos;
  }
  return {
    x: (x * compositionFit.scale + compositionFit.x) * canvas.clientWidth / canvas.width,
    y: (y * compositionFit.scale + compositionFit.y) * canvas.clientHeight / canvas.height,
  };
}

function textPoint(event, layer) {
  const rows = positions.get(layer)?.rows;
  if (!rows?.length) return { offset: layer.text.length, row: undefined };
  const point = canvasPoint(event);
  const { x, y } = localPoint(layer, point.x, point.y);
  const row = closest(rows, (line) => Math.abs((line.top + line.bottom) / 2 - y));
  return { offset: closest(row.carets, (caret) => Math.abs(caret.x - x)).offset, row };
}

function setTextRange(anchor, focus, row) {
  preferredRow = row;
  poem.setSelectionRange(Math.min(anchor, focus), Math.max(anchor, focus), focus < anchor ? "backward" : "forward");
  updateSelectionActions();
}

function focusOffset() {
  return poem.selectionDirection === "backward" ? poem.selectionStart : poem.selectionEnd;
}

function anchorOffset() {
  return poem.selectionDirection === "backward" ? poem.selectionEnd : poem.selectionStart;
}

editText.addEventListener("click", () => {
  if (editing) setEditing(false);
  else {
    const offset = poem.value.length;
    poem.setSelectionRange(offset, offset);
    setEditing(true);
  }
});
new ResizeObserver(() => {
  updateTextDecoration();
  updateOutline();
}).observe(canvas);

function makeLayer(text, source) {
  return {
    id: nextLayerId++, text, letterStyles: Array(text.length).fill(null),
    font: source?.font ?? "block", alignment: source?.alignment ?? "left",
    size: source?.size ?? Number(size.defaultValue),
    spacing: source?.spacing ?? Number(spacing.defaultValue),
    leading: source?.leading ?? Number(leading.defaultValue),
    ink: source?.ink ?? defaultInk, highlight: null,
    ...Object.fromEntries(paddingFields.map((field) => [field.id, Number(field.defaultValue)])),
    x: 0, y: 0, rotation: 0, scale: 1,
  };
}

function layerName(layer) {
  return layer.text.split("\n").find((line) => line.trim())?.trim() || `Text layer ${layer.id}`;
}

function updateLayers() {
  if (layerDrag) finishLayerDrag(false);
  const focusedLayer = document.activeElement?.dataset.layerId;
  const entries = [...layers].reverse().map((layer) => {
    const selected = !backgroundSelected && layer === activeLayer;
    const entry = document.createElement("div");
    entry.className = "layer-entry";
    entry.dataset.layerEntry = layer.id;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "layer-row";
    button.dataset.layerId = layer.id;
    button.setAttribute("aria-pressed", String(selected));
    if (layers.length > 1) {
      button.setAttribute("aria-describedby", "layer-help");
      button.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
    }
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.style.setProperty("--color", layer.ink.hex);
    const label = document.createElement("span");
    label.className = "layer-name";
    label.textContent = layerName(layer);
    button.append(chip, label);
    entry.append(button);
    if (layers.length > 1) {
      const handle = document.createElement("span");
      handle.className = "layer-handle";
      handle.setAttribute("aria-hidden", "true");
      button.append(handle);
    }
    if (selected) {
      entry.classList.add("has-trash");
      const trash = document.createElement("button");
      trash.type = "button";
      trash.className = "layer-trash";
      trash.title = "Delete layer";
      trash.setAttribute("aria-label", `Delete layer: ${layerName(layer)}`);
      const icon = document.createElement("span");
      icon.className = "trash-icon";
      icon.setAttribute("aria-hidden", "true");
      trash.append(icon);
      entry.append(trash);
    }
    return entry;
  });
  layerList.replaceChildren(...entries);
  layerList.hidden = entries.length === 0;
  clearAllButton.disabled = entries.length === 0;
  layerHelp.hidden = entries.length < 2;
  if (focusedLayer) entries.find((entry) => entry.dataset.layerEntry === focusedLayer)?.firstElementChild.focus();
}

function setBackgroundSelected(selected) {
  backgroundSelected = selected;
  backgroundLayer.setAttribute("aria-pressed", String(selected));
  typography.hidden = selected;
  colorUsage.hidden = selected;
}

backgroundLayer.addEventListener("click", () => {
  if (editing) setEditing(false, false);
  setBackgroundSelected(true);
  updateColors();
});

function selectEmptyCanvas() {
  if (editing) setEditing(false, false);
  activeLayer = undefined;
  boxVisible = false;
  setBackgroundSelected(true);
  updateColors();
}

clearAllButton.addEventListener("click", () => {
  if (!layers.length) return;
  editDocument(() => {
    cancelGestures();
    layers.length = 0;
    manualFit = null;
    selectEmptyCanvas();
    layerFeedback.textContent = "Cleared all text layers.";
  });
  undoButton.focus({ preventScroll: true });
});

function selectLayer(layer) {
  if (layer === activeLayer && !backgroundSelected) return;
  setBackgroundSelected(false);
  if (editing) setEditing(false, false);
  activeLayer = layer;
  editingRange = null;
  poem.value = layer.text;
  poem.setSelectionRange(0, 0);
  updateTypeFields();
  updateColors();
}

layerList.addEventListener("click", (event) => {
  if (suppressLayerClick && event.detail) return;
  if (event.target.closest(".layer-trash")) {
    editDocument(() => {
      const index = layers.indexOf(activeLayer);
      const removed = layers[index];
      layers.splice(index, 1);
      if (layers.length) {
        selectLayer(layers[Math.min(index, layers.length - 1)]);
        layerList.querySelector('[aria-pressed="true"]').focus();
      } else {
        selectEmptyCanvas();
        backgroundLayer.focus();
      }
      layerFeedback.textContent = `Deleted ${layerName(removed)}.`;
    });
    return;
  }
  const button = event.target.closest("[data-layer-id]");
  if (button) {
    boxVisible = true;
    selectLayer(layers.find(({ id }) => id === Number(button.dataset.layerId)));
  }
});

function rearrangeRows(entry, next) {
  if (entry === next || entry.nextElementSibling === next) return;
  if (reduceMotion.matches) {
    layerList.insertBefore(entry, next);
    return;
  }
  const rows = [...layerList.children].filter((row) => row !== entry);
  const before = rows.map((row) => row.getBoundingClientRect().top);
  rows.forEach((row) => row.getAnimations().forEach((animation) => animation.cancel()));
  layerList.insertBefore(entry, next);
  const after = rows.map((row) => row.getBoundingClientRect().top);
  rows.forEach((row, index) => {
    const delta = before[index] - after[index];
    if (Math.abs(delta) > 1) {
      row.animate([{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }], {
        duration: 170, easing: "cubic-bezier(.2,.7,.3,1)",
      });
    }
  });
}

function commitLayerOrder(entry) {
  editDocument(() => {
    const byId = new Map(layers.map((layer) => [layer.id, layer]));
    const displayed = [...layerList.children].map((row) => byId.get(Number(row.dataset.layerEntry)));
    layers.splice(0, layers.length, ...displayed.slice().reverse());
    layerFeedback.textContent = `${layerName(byId.get(Number(entry.dataset.layerEntry)))} moved to position ${[...layerList.children].indexOf(entry) + 1} of ${displayed.length}.`;
    render();
  });
}

layerList.addEventListener("keydown", (event) => {
  const button = event.target.closest("[data-layer-id]");
  if (!button || !event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
  event.preventDefault();
  if (layerDrag) return;
  const entry = button.parentElement;
  const other = event.key === "ArrowUp" ? entry.previousElementSibling : entry.nextElementSibling;
  if (!other) return;
  rearrangeRows(entry, event.key === "ArrowUp" ? other : other.nextElementSibling);
  commitLayerOrder(entry);
  button.focus({ preventScroll: true });
});

function positionDraggedLayer(gesture, autoScroll) {
  const bounds = layerList.getBoundingClientRect();
  const edge = 19;
  const y = gesture.clientY;
  if (autoScroll && y < bounds.top + edge) layerList.scrollTop -= Math.min(12, (bounds.top + edge - y) / 2);
  else if (autoScroll && y > bounds.bottom - edge) layerList.scrollTop += Math.min(12, (y - bounds.bottom + edge) / 2);

  const top = y - gesture.grabOffset;
  gesture.ghost.style.transform = `translate3d(${gesture.left}px, ${top}px, 0)`;
  const center = top + gesture.height / 2 - bounds.top + layerList.scrollTop;
  const next = [...layerList.children].find((row) =>
    row !== gesture.entry && center < row.offsetTop + row.offsetHeight / 2);
  rearrangeRows(gesture.entry, next ?? null);
}

function followLayerDrag() {
  const gesture = layerDrag;
  if (!gesture?.ghost) return;
  positionDraggedLayer(gesture, true);
  gesture.frame = requestAnimationFrame(followLayerDrag);
}

function liftLayer(gesture) {
  if (layerDrag !== gesture || !gesture.entry.isConnected) return;
  const bounds = gesture.entry.getBoundingClientRect();
  gesture.height = bounds.height;
  gesture.left = bounds.left;
  gesture.grabOffset = gesture.startY - bounds.top;
  gesture.previousNext = gesture.entry.nextElementSibling;
  const ghost = gesture.entry.cloneNode(true);
  ghost.classList.add("layer-ghost");
  ghost.style.width = `${bounds.width}px`;
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  gesture.ghost = ghost;
  document.body.append(ghost);
  gesture.entry.classList.add("is-lifted");
  layerList.classList.add("is-sorting");
  layerList.setPointerCapture(gesture.id);
  followLayerDrag();
}

layerList.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const button = event.target.closest("[data-layer-id]");
  if (!button) return;
  if (event.pointerType !== "touch" && layers.length < 2) return;
  const gesture = {
    id: event.pointerId, entry: button.parentElement, startY: event.clientY,
    clientY: event.clientY, touch: event.pointerType === "touch",
  };
  if (layers.length > 1) gesture.timer = setTimeout(() => liftLayer(gesture), 190);
  layerDrag = gesture;
});

window.addEventListener("pointermove", (event) => {
  const gesture = layerDrag;
  if (event.pointerId !== gesture?.id) return;
  const delta = gesture.clientY - event.clientY;
  gesture.clientY = event.clientY;
  if (!gesture.ghost && gesture.touch && Math.abs(gesture.startY - event.clientY) > 8) {
    clearTimeout(gesture.timer);
    gesture.scrolling = true;
  }
  if (gesture.scrolling) {
    if (layerList.scrollHeight > layerList.clientHeight) layerList.scrollTop += delta;
    else window.scrollBy(0, delta);
  }
});

function finishLayerDrag(commit) {
  const gesture = layerDrag;
  layerDrag = null;
  clearTimeout(gesture.timer);
  if (gesture.ghost || gesture.scrolling) {
    suppressLayerClick = true;
    setTimeout(() => { suppressLayerClick = false; }, 0);
  }
  if (!gesture.ghost) return;
  cancelAnimationFrame(gesture.frame);
  layerList.classList.remove("is-sorting");
  if (layerList.hasPointerCapture(gesture.id)) layerList.releasePointerCapture(gesture.id);
  if (commit) {
    positionDraggedLayer(gesture, false);
    commitLayerOrder(gesture.entry);
  } else rearrangeRows(gesture.entry, gesture.previousNext);

  const finish = () => {
    gesture.entry.classList.remove("is-lifted");
    gesture.ghost.remove();
  };
  if (reduceMotion.matches || !gesture.entry.isConnected) {
    finish();
    return;
  }
  const bounds = gesture.entry.getBoundingClientRect();
  const animation = gesture.ghost.animate([
    { transform: gesture.ghost.style.transform },
    { transform: `translate3d(${bounds.left}px, ${bounds.top}px, 0)` },
  ], { duration: 140, easing: "ease-out", fill: "forwards" });
  animation.finished.then(finish, finish);
}

for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
  window.addEventListener(event, (pointer) => {
    if (pointer.pointerId !== layerDrag?.id) return;
    if (event === "lostpointercapture" && pointer.target !== layerList) return;
    if (event === "pointerup") layerDrag.clientY = pointer.clientY;
    finishLayerDrag(event === "pointerup");
  });
}
window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !layerDrag?.ghost) return;
  event.preventDefault();
  finishLayerDrag(false);
});

document.querySelector("#add-layer").addEventListener("click", () => {
  editDocument(() => {
    const layer = makeLayer("New text", activeLayer);
    if (activeLayer) {
      layer.y = Math.min(0.35, activeLayer.y + 0.14);
      layer.x = activeLayer.x;
    }
    layers.push(layer);
    selectLayer(layer);
    poem.select();
    setEditing(true);
  });
});

function moveLayer(layer, x, y) {
  layer.x = Math.max(-0.95, Math.min(0.95, x));
  layer.y = Math.max(-0.95, Math.min(0.95, y));
  render();
}

function canvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) * canvas.width / bounds.width - compositionFit.x) / compositionFit.scale,
    y: ((event.clientY - bounds.top) * canvas.height / bounds.height - compositionFit.y) / compositionFit.scale,
  };
}

document.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || palette.open) return;
  if (event.target === canvas || event.target.closest("#transform-box")) return;
  if (event.target.closest("button, label, input, select, textarea")) return;
  boxVisible = false;
  if (editing) setEditing(false, false);
  else updateOutline();
});

canvas.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  const { x, y } = canvasPoint(event);
  const tolerance = 6 * canvas.width / canvas.clientWidth / compositionFit.scale;
  const hits = (candidate) => {
    const frame = positions.get(candidate)?.frame;
    if (!frame) return false;
    const local = localPoint(candidate, x, y);
    const pad = tolerance * 1.67 / (candidate.scale || 1);
    return local.x >= frame.left - pad && local.x <= frame.right + pad
      && local.y >= frame.top - pad && local.y <= frame.bottom + pad;
  };
  const activeLocal = activeLayer ? localPoint(activeLayer, x, y) : { x, y };
  const isActiveText = editing && (hits(activeLayer) || positions.get(activeLayer)?.rows.some((row) =>
    activeLocal.x >= row.carets[0].x - tolerance && activeLocal.x <= row.carets.at(-1).x + tolerance
    && activeLocal.y >= row.top && activeLocal.y <= row.bottom));
  const layer = isActiveText ? activeLayer : [...layers].reverse().find(hits);
  if (isActiveText) {
    const point = textPoint(event, activeLayer);
    const anchor = event.shiftKey ? anchorOffset() : point.offset;
    drag = { id: event.pointerId, selecting: true, anchor, x: event.clientX, y: event.clientY };
    poem.focus({ preventScroll: true });
    setTextRange(anchor, point.offset, point.row);
  } else if (layer) {
    boxVisible = true;
    selectLayer(layer);
    drag = {
      layer, id: event.pointerId, x: event.clientX, y: event.clientY,
      originX: layer.x, originY: layer.y, fit: compositionFit,
    };
    canvas.focus({ preventScroll: true });
  } else {
    boxVisible = false;
    if (editing) setEditing(false);
    else {
      canvas.focus({ preventScroll: true });
      updateOutline();
    }
    return;
  }
  canvas.setPointerCapture(event.pointerId);
});

function applyHandle(event) {
  const transform = layerTransform(drag.layer);
  if (!transform) return;
  const now = canvasPoint(event);
  if (drag.handle === "rotate") {
    const angle = Math.atan2(now.y - transform.cy, now.x - transform.cx);
    let rotation = drag.originRotation + angle - drag.startAngle;
    const turns = Math.round(rotation / (Math.PI * 2));
    if (Math.abs(rotation - turns * Math.PI * 2) < 0.05) rotation = turns * Math.PI * 2;
    drag.layer.rotation = rotation;
  } else {
    const start = canvasPoint({ clientX: drag.x, clientY: drag.y });
    const startDist = Math.max(12, Math.hypot(start.x - transform.cx, start.y - transform.cy));
    const dist = Math.hypot(now.x - transform.cx, now.y - transform.cy);
    drag.layer.scale = Math.max(0.15, Math.min(8, drag.originScale * dist / startDist));
  }
  render();
}

function onCanvasPointerMove(event) {
  if (event.pointerId !== drag?.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moving && Math.hypot(dx, dy) < 3) return;
  drag.moving = true;
  if (drag.handle) {
    beginCoalesce(drag.handle === "rotate" ? "rotate" : "scale");
    if (drag.handle === "scale" && !manualFit) {
      // Keep the current fit as the starting size for the manual resize.
      manualFit = drag.fit;
    }
    transformBox.classList.toggle("rotating", drag.handle === "rotate");
    applyHandle(event);
    return;
  }
  if (drag.selecting) {
    const point = textPoint(event, activeLayer);
    setTextRange(drag.anchor, point.offset, point.row);
    return;
  }
  beginCoalesce("move");
  canvas.classList.add("dragging");
  const bounds = canvas.getBoundingClientRect();
  moveLayer(drag.layer, drag.originX + dx / (bounds.width * drag.fit.scale),
    drag.originY + dy / (bounds.height * drag.fit.scale));
}
canvas.addEventListener("pointermove", onCanvasPointerMove);
window.addEventListener("pointermove", (event) => {
  if (drag?.handle) onCanvasPointerMove(event);
});

function endDrag(event) {
  if (event.pointerId !== drag?.id) return;
  const gesture = drag;
  drag = null;
  canvas.classList.remove("dragging");
  transformBox.classList.remove("rotating");
  updateOutline();
  if (gesture.moving) {
    sealCoalesce();
    if (gesture.fit) render();
    return;
  }
  if (event.type !== "pointerup" || gesture.handle) return;
  const point = textPoint(event, activeLayer);
  const previousTap = lastTextTap;
  const doubleTap = previousTap && event.timeStamp - previousTap.time < 400
    && Math.hypot(event.clientX - previousTap.x, event.clientY - previousTap.y) < 14;
  if (gesture.selecting) {
    if (doubleTap) {
      const words = [...poem.value.matchAll(/\S+/g)];
      const word = words.find((match) => point.offset >= match.index && point.offset <= match.index + match[0].length);
      if (word) setTextRange(word.index, word.index + word[0].length, point.row);
      lastTextTap = undefined;
    } else {
      lastTextTap = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    }
    return;
  }
  if (doubleTap) {
    setTextRange(point.offset, point.offset, point.row);
    setEditing(true);
    lastTextTap = undefined;
  } else {
    lastTextTap = { time: event.timeStamp, x: event.clientX, y: event.clientY };
  }
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(event, endDrag);
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
transformBox.addEventListener("pointerdown", (event) => {
  const handle = event.target.closest("[data-handle]");
  if (!handle || !activeLayer || event.button !== 0) return;
  event.preventDefault();
  const point = canvasPoint(event);
  const transform = layerTransform(activeLayer);
  if (!transform) return;
  drag = {
    id: event.pointerId,
    handle: handle.dataset.handle,
    layer: activeLayer,
    x: event.clientX,
    y: event.clientY,
    fit: compositionFit,
    originScale: activeLayer.scale || 1,
    originRotation: activeLayer.rotation || 0,
    startAngle: Math.atan2(point.y - transform.cy, point.x - transform.cx),
  };
  handle.setPointerCapture(event.pointerId);
});

canvas.addEventListener("keydown", (event) => {
  if (backgroundSelected) return;
  if (event.key === "Enter" || event.key === "F2") {
    event.preventDefault();
    editText.click();
    return;
  }
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction || editing) return;
  event.preventDefault();
  beginCoalesce("nudge");
  const step = event.shiftKey ? 24 : 6;
  moveLayer(activeLayer, activeLayer.x + step * direction[0] / canvas.width,
    activeLayer.y + step * direction[1] / canvas.height);
});

poem.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Escape") {
    event.preventDefault();
    setEditing(false);
    return;
  }
  const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
  if (!vertical || event.metaKey || event.ctrlKey || event.altKey) {
    preferredRow = undefined;
    return;
  }
  const rows = positions.get(activeLayer)?.rows;
  if (!rows?.length) return;
  event.preventDefault();
  const { row, caret } = locateCaret(rows, focusOffset());
  const next = rows[rows.indexOf(row) + (event.key === "ArrowUp" ? -1 : 1)];
  if (!next) return;
  const target = closest(next.carets, (candidate) => Math.abs(candidate.x - caret.x));
  setTextRange(event.shiftKey ? anchorOffset() : target.offset, target.offset, next);
});

function typeRange(property) {
  const selection = textSelection();
  if (selection && property === "leading") {
    return logicalLineRange(activeLayer.text, selection.start, selection.end);
  }
  return selection;
}

function typeValue(property) {
  const range = typeRange(property);
  if (!range) return activeLayer[property];
  const value = styleAt(activeLayer, range.start, property);
  for (let offset = range.start + 1; offset < range.end; offset++) {
    if (styleAt(activeLayer, offset, property) !== value) return undefined;
  }
  return value;
}

function displayTypeField(field) {
  let value = typeValue(field.id);
  if (field === paddingAll) {
    const values = paddingFields.map(({ id }) => typeValue(id));
    value = values.every((side) => side === values[0]) ? values[0] : undefined;
  }
  field.value = value ?? "";
  field.placeholder = value === undefined ? "Mixed" : "";
  field.parentElement.classList.toggle("is-mixed", value === undefined);
}

function selectedGlyphOffsets() {
  const range = textSelection();
  if (!range || backgroundSelected) return [];
  const offsets = [];
  let offset = range.start;
  for (const glyph of activeLayer.text.slice(range.start, range.end)) {
    if (glyph.trim() && supportsGlyph(typefaces[styleAt(activeLayer, offset, "font")], glyph)) offsets.push(offset);
    offset += glyph.length;
  }
  return offsets;
}

function syncFlipButtons() {
  const offsets = selectedGlyphOffsets();
  for (const button of flipButtons) {
    const count = offsets.filter((offset) => styleAt(activeLayer, offset, button.dataset.flip)).length;
    button.disabled = offsets.length === 0;
    button.setAttribute("aria-pressed", count === 0 ? "false" : count === offsets.length ? "true" : "mixed");
  }
}

for (const button of flipButtons) {
  button.addEventListener("click", () => {
    const offsets = selectedGlyphOffsets();
    if (offsets.length === 0) return;
    editDocument(() => {
      const property = button.dataset.flip;
      const flip = !offsets.every((offset) => styleAt(activeLayer, offset, property));
      for (const offset of offsets) setTypeValue(property, flip ? true : undefined, { start: offset, end: offset + 1 });
      poem.focus({ preventScroll: true });
      syncFlipButtons();
      render();
    });
  });
}

function syncSelectionTypography(force = false) {
  typeScope.hidden = !textSelection();
  syncFlipButtons();
  const fontMenu = editor.elements.font;
  if (force || fontMenu !== document.activeElement) fontMenu.value = typeValue("font") ?? "";
  for (const field of typeFields) {
    if (force || field !== document.activeElement) displayTypeField(field);
  }
}

function syncPaddingFields() {
  for (const field of [...paddingFields, paddingAll]) {
    if (field !== document.activeElement) displayTypeField(field);
  }
}

function updateTypeFields() {
  editor.elements.alignment.value = activeLayer.alignment;
  syncSelectionTypography(true);
}

function setTypeValue(property, value, range = typeRange(property)) {
  if (!range) {
    activeLayer[property] = value;
    return;
  }
  for (let offset = range.start; offset < range.end; offset++) {
    const style = activeLayer.letterStyles[offset] ?? {};
    if (value === undefined) delete style[property];
    else style[property] = value;
    activeLayer.letterStyles[offset] = style;
  }
}

function setTypeField(field, value) {
  if (field === paddingAll) {
    for (const side of paddingFields) setTypeValue(side.id, value);
  } else {
    setTypeValue(field.id, value);
  }
  if (field === paddingAll || paddingFields.includes(field)) syncPaddingFields();
  field.parentElement.classList.remove("is-mixed");
  render();
}

editor.addEventListener("submit", (event) => event.preventDefault());
poem.addEventListener("beforeinput", (event) => {
  let start = poem.selectionStart;
  let end = poem.selectionEnd;
  if (start === end && event.inputType === "deleteContentBackward") start = Math.max(0, start - 1);
  if (start === end && event.inputType === "deleteContentForward") end = Math.min(poem.value.length, end + 1);
  editingRange = event.inputType.startsWith("history") ? null : { start, end };
});
poem.addEventListener("input", () => {
  beginCoalesce("text");
  replaceLayerText(activeLayer, poem.value, editingRange);
  editingRange = null;
  updateSelectionActions();
  updateLayers();
  render();
  scheduleSeal();
});
for (const field of numericFields) {
  field.addEventListener("input", () => {
    if (field.value && field.validity.valid) {
      beginCoalesce("number");
      setTypeField(field, field.valueAsNumber);
    }
  });
  field.addEventListener("change", () => {
    const value = field.valueAsNumber;
    const step = Number(field.step);
    if (Number.isFinite(value)) {
      beginCoalesce("number");
      const min = Number(field.min);
      const max = Number(field.max);
      const bounded = Math.max(min, Math.min(value, max));
      setTypeField(field, min + Math.round((bounded - min) / step) * step);
    }
    displayTypeField(field);
    sealCoalesce();
  });
  field.addEventListener("blur", () => sealCoalesce());
  field.addEventListener("keydown", (event) => {
    if (event.key === "Enter") field.blur();
  });
}
typography.addEventListener("change", ({ target }) => {
  if (target.name === "font" && target.value) {
    editDocument(() => {
      setTypeValue("font", target.value);
      render();
    });
  } else if (target.name === "alignment") {
    editDocument(() => {
      activeLayer.alignment = target.value;
      render();
    });
  }
});
for (const format of editor.elements.format) {
  format.addEventListener("change", () => editDocument(() => {
    manualFit = null;
    render();
  }));
}
document.querySelector("#reset-type").addEventListener("click", () => {
  editDocument(() => {
    const selection = textSelection();
    if (selection) {
      for (const field of typeFields) setTypeValue(field.id, undefined);
      setTypeValue("font", undefined);
      for (const button of flipButtons) setTypeValue(button.dataset.flip, undefined);
    } else {
      const wholeLayer = { start: 0, end: activeLayer.text.length };
      for (const field of typeFields) {
        activeLayer[field.id] = Number(field.defaultValue);
        setTypeValue(field.id, undefined, wholeLayer);
      }
      activeLayer.font = "block";
      setTypeValue("font", undefined, wholeLayer);
      for (const button of flipButtons) setTypeValue(button.dataset.flip, undefined, wholeLayer);
      activeLayer.alignment = "left";
    }
    updateTypeFields();
    render();
  });
});

function exportMetadata() {
  const author = "Second Realm";
  const exportedAt = new Date().toISOString();
  const project = {
    version: 1,
    author,
    exportedAt,
    canvas: {
      width: canvas.width,
      height: canvas.height,
      format: editor.elements.format.value,
    },
    background: paper,
    fonts: Object.fromEntries(Object.entries(typefaces).map(([key, { family }]) => [key, family])),
    layerOrder: "back-to-front",
    fit: { mode: manualFit ? "manual" : "automatic", ...compositionFit },
    layers,
  };
  return {
    Author: author,
    "Creation Time": exportedAt,
    Software: "TYPE",
    "TYPE Project": JSON.stringify(project),
  };
}

download.addEventListener("click", async () => {
  if (!ready || exporting) return;
  exporting = true;
  updateDownload();
  const name = `type-${canvas.width}x${canvas.height}.png`;
  try {
    const metadata = exportMetadata();
    const image = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!image) throw new Error();
    const url = URL.createObjectURL(await addPngMetadata(image, metadata));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } catch {
    status.textContent = "The PNG couldn’t be saved. Try again.";
  } finally {
    exporting = false;
    updateDownload();
  }
});

const HISTORY_LIMIT = 100;
const history = { past: [], future: [] };
let snapshot = null;
let coalesceBase = null;
let coalesceKind = null;
let coalesceTimer = 0;
let restoring = false;

function updateHistoryButtons() {
  const pending = coalesceBase && signature(coalesceBase) !== signature(capture());
  undoButton.disabled = history.past.length === 0 && !pending;
  redoButton.disabled = history.future.length === 0;
}

function capture() {
  return structuredClone({
    format: editor.elements.format.value,
    manualFit,
    paper,
    backgroundSelected,
    activeId: activeLayer?.id ?? null,
    selection: editing ? {
      start: poem.selectionStart,
      end: poem.selectionEnd,
      direction: poem.selectionDirection,
    } : null,
    layers,
  });
}

function styleSignature(style) {
  if (!style) return null;
  const entry = {};
  if (style.font !== undefined) entry.font = style.font;
  if (style.size !== undefined) entry.size = style.size;
  if (style.spacing !== undefined) entry.spacing = style.spacing;
  if (style.leading !== undefined) entry.leading = style.leading;
  if (style.flipX) entry.flipX = true;
  if (style.flipY) entry.flipY = true;
  for (const key of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]) {
    if (style[key] !== undefined) entry[key] = style[key];
  }
  if (style.ink) entry.ink = style.ink.id;
  if ("highlight" in style) entry.highlight = style.highlight ? style.highlight.id : null;
  return entry;
}

function signature(state) {
  return JSON.stringify({
    format: state.format,
    manualFit: state.manualFit,
    paper: state.paper?.id ?? null,
    layers: state.layers.map((layer) => ({
      text: layer.text,
      font: layer.font,
      alignment: layer.alignment,
      size: layer.size,
      spacing: layer.spacing,
      leading: layer.leading,
      ink: layer.ink?.id ?? null,
      highlight: layer.highlight ? layer.highlight.id : null,
      paddingTop: layer.paddingTop,
      paddingRight: layer.paddingRight,
      paddingBottom: layer.paddingBottom,
      paddingLeft: layer.paddingLeft,
      x: layer.x,
      y: layer.y,
      rotation: layer.rotation || 0,
      scale: layer.scale ?? 1,
      letters: layer.letterStyles.map(styleSignature),
    })),
  });
}

function pushHistory(previous, next) {
  if (!previous || signature(previous) === signature(next)) return;
  history.past.push(previous);
  history.future = [];
  if (history.past.length > HISTORY_LIMIT) history.past.shift();
  snapshot = next;
}

function sealCoalesce() {
  if (restoring || !coalesceBase) return;
  clearTimeout(coalesceTimer);
  const base = coalesceBase;
  coalesceBase = null;
  coalesceKind = null;
  const next = capture();
  if (signature(base) === signature(next)) return;
  pushHistory(base, next);
  updateHistoryButtons();
}

function beginCoalesce(kind) {
  if (restoring) return;
  if (coalesceBase && coalesceKind !== kind) sealCoalesce();
  if (!coalesceBase) coalesceBase = snapshot;
  coalesceKind = kind;
  updateHistoryButtons();
}

function scheduleSeal() {
  clearTimeout(coalesceTimer);
  coalesceTimer = setTimeout(sealCoalesce, 700);
}

function editDocument(mutate) {
  if (restoring) {
    mutate();
    return;
  }
  sealCoalesce();
  const before = snapshot;
  mutate();
  const next = capture();
  pushHistory(before, next);
  updateHistoryButtons();
}

function cancelGestures() {
  if (layerDrag) finishLayerDrag(false);
  drag = null;
  updateCenterGuides();
  canvas.classList.remove("dragging");
  transformBox.classList.remove("rotating");
}

function restore(state) {
  restoring = true;
  cancelGestures();
  if (palette.open) palette.close();
  const live = structuredClone(state);
  snapshot = structuredClone(state);
  editor.elements.format.value = live.format;
  manualFit = live.manualFit ?? null;
  paper = live.paper;
  layers.splice(0, layers.length, ...live.layers);
  nextLayerId = Math.max(1, ...layers.map((layer) => layer.id + 1), 1);
  activeLayer = layers.find((layer) => layer.id === live.activeId);
  const selectBackground = live.backgroundSelected || !activeLayer;
  if (!activeLayer && layers.length && !selectBackground) activeLayer = layers.at(-1);
  setBackgroundSelected(selectBackground || !activeLayer);
  if (activeLayer) poem.value = activeLayer.text;
  if (editing && (selectBackground || !activeLayer)) setEditing(false, false);
  else if (editing && activeLayer && live.selection) {
    const end = poem.value.length;
    poem.setSelectionRange(
      Math.min(live.selection.start, end),
      Math.min(live.selection.end, end),
      live.selection.direction === "backward" ? "backward" : "forward",
    );
  }
  if (activeLayer && !backgroundSelected) updateTypeFields();
  updateColors();
  restoring = false;
  updateHistoryButtons();
}

function undo() {
  sealCoalesce();
  cancelGestures();
  if (!history.past.length) return;
  history.future.push(snapshot);
  restore(history.past.pop());
}

function redo() {
  sealCoalesce();
  cancelGestures();
  if (!history.future.length) return;
  history.past.push(snapshot);
  restore(history.future.pop());
}

function usesNativeUndo(target) {
  if (target === poem || numericFields.includes(target)) return false;
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

undoButton.addEventListener("click", undo);
redoButton.addEventListener("click", redo);
window.addEventListener("keyup", (event) => {
  if (coalesceKind === "nudge" && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
    sealCoalesce();
  }
});
window.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  const meta = event.metaKey || event.ctrlKey;
  if (!meta || event.altKey) return;
  const key = event.key.toLowerCase();
  if (usesNativeUndo(event.target)) return;
  if (key === "y" || (key === "z" && event.shiftKey)) {
    event.preventDefault();
    redo();
  } else if (key === "z") {
    event.preventDefault();
    undo();
  }
});
function randomColor(except) {
  const choices = primitives.filter((color) => color.hex !== except?.hex);
  return choices[Math.floor(Math.random() * choices.length)];
}
paper = randomColor();
layers.push(makeLayer(poem.value, { ink: randomColor(paper), alignment: "center" }));
selectLayer(layers[0]);
snapshot = capture();
updateHistoryButtons();
