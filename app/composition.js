"use strict";

function replaceLayerText(layer, nextText, editingRange) {
  const previousText = layer.text;
  const previousStyles = layer.letterStyles;
  if (previousText === nextText) return;

  let start = editingRange?.start ?? 0;
  let end = editingRange?.end ?? previousText.length;
  const lengthChange = nextText.length - previousText.length;
  if (!editingRange || start > end + lengthChange
      || previousText.slice(0, start) !== nextText.slice(0, start)
      || previousText.slice(end) !== nextText.slice(end + lengthChange)) {
    start = 0;
    end = previousText.length;
    while (start < end && previousText[start] === nextText[start]) start++;
    while (end > start && end + lengthChange > start
      && previousText[end - 1] === nextText[end + lengthChange - 1]) end--;
  }

  const addedLength = end - start + lengthChange;
  const adjacent = previousStyles[previousText[start - 1] === "\n" ? start : Math.max(0, start - 1)];
  const inherited = {};
  for (const property of ["font", "size", "spacing", "leading"]) {
    if (adjacent?.[property] !== undefined) inherited[property] = adjacent[property];
  }
  layer.letterStyles = [
    ...previousStyles.slice(0, start),
    ...Array.from({ length: addedLength }, () => ({ ...inherited })),
    ...previousStyles.slice(end),
  ];
  layer.text = nextText;
}

function logicalLineRange(text, start, end) {
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const newline = text.indexOf("\n", Math.max(start, end - 1));
  return { start: start === 0 ? 0 : lineStart, end: newline < 0 ? text.length : newline + 1 };
}

function isSpace({ value }) {
  return value === " " || value === "\u00a0";
}

function wrapLayer(glyphs, maxWidth, layer) {
  const lines = [];
  let line = [];
  let lineWidth = 0;
  let token = [];
  let start = 0;
  let logicalStart = 0;

  function pushLine(end, next = end) {
    lines.push({ glyphs: line, start, end, logicalStart });
    start = next;
    line = [];
    lineWidth = 0;
  }

  function addToken() {
    if (!token.length) return;
    const tokenWidth = token.reduce((total, glyph) => total + glyph.advance, 0);
    if (lineWidth + tokenWidth <= maxWidth) {
      line.push(...token);
      lineWidth += tokenWidth;
    } else {
      if (line.some((glyph) => !isSpace(glyph))) pushLine(token[0].offset);
      else {
        line = [];
        lineWidth = 0;
      }
      if (!isSpace(token[0])) {
        for (const glyph of token) {
          if (line.length && lineWidth + glyph.advance > maxWidth) pushLine(glyph.offset);
          line.push(glyph);
          lineWidth += glyph.advance;
        }
      }
    }
    token = [];
  }

  for (const glyph of glyphs) {
    if (glyph.value === "\n") {
      addToken();
      pushLine(glyph.offset, glyph.offset + 1);
      logicalStart = glyph.offset + 1;
    } else {
      if (token.length && isSpace(token[0]) !== isSpace(glyph)) addToken();
      token.push(glyph);
    }
  }
  addToken();
  pushLine(layer.text.length);
  return lines;
}

function layoutLayer(context, layer, glyphs, width, height, family) {
  const padding = Math.round(Math.min(width, height) * 0.09);
  let currentFont;
  const measurements = new Map();

  function setFont(size, family) {
    const font = `400 ${size}px ${family}`;
    if (currentFont === font) return;
    context.font = font;
    currentFont = font;
  }

  function measure(value, size, family) {
    const key = `${family}/${size}/${value}`;
    if (!measurements.has(key)) {
      setFont(size, family);
      measurements.set(key, context.measureText(value));
    }
    return measurements.get(key);
  }

  if ("letterSpacing" in context) context.letterSpacing = "0px";
  for (const glyph of glyphs) {
    if (glyph.value === "\n") continue;
    glyph.metrics = measure(glyph.value, glyph.size, glyph.family);
    glyph.advance = Math.max(1, glyph.metrics.width + glyph.spacing);
  }

  let baseline = 0;
  const lines = wrapLayer(glyphs, width - 2 * padding, layer).map((entry) => {
    let count = entry.glyphs.length;
    while (count && isSpace(entry.glyphs[count - 1])) count--;
    const items = entry.glyphs.slice(0, count);
    const maxSize = items.length ? Math.max(...items.map((glyph) => glyph.size))
      : layer.letterStyles[entry.logicalStart]?.size ?? layer.size;
    const ascent = items.length ? Math.max(...items.map((glyph) =>
      Math.max(glyph.metrics.actualBoundingBoxAscent, measure("A", glyph.size, glyph.family).actualBoundingBoxAscent)))
      : measure("A", maxSize, family).actualBoundingBoxAscent;
    const descent = Math.max(0, ...items.map((glyph) => glyph.metrics.actualBoundingBoxDescent));
    const leading = layer.letterStyles[entry.logicalStart]?.leading ?? layer.leading;
    const line = { entry, items, maxSize, ascent, descent, baseline };
    baseline += leading;
    return line;
  });

  const blockTop = Math.min(...lines.map(({ baseline, ascent }) => baseline - ascent));
  const blockBottom = Math.max(...lines.map(({ baseline, descent }) => baseline + descent));
  const startY = Math.max(padding, (height - blockBottom + blockTop) / 2) - blockTop + layer.y * height;
  const boxes = [];
  const rows = [];
  const paintedLines = [];

  for (const { entry, items, maxSize, ascent, descent, baseline } of lines) {
    const lineWidth = items.reduce((total, glyph) => total + glyph.advance, 0);
    const x = { left: padding, center: (width - lineWidth) / 2, right: width - padding - lineWidth }[layer.alignment] + layer.x * width;
    const y = startY + baseline;
    const carets = [{ offset: entry.start, x }];
    const advances = [x];
    let nextX = x;
    for (const glyph of entry.glyphs) {
      if (glyph.offset > carets.at(-1).offset) carets.push({ offset: glyph.offset, x: nextX });
      nextX += glyph.advance;
      carets.push({ offset: glyph.offset + glyph.value.length, x: nextX });
      if (advances.length <= items.length) advances.push(nextX);
    }
    if (entry.end > carets.at(-1).offset) carets.push({ offset: entry.end, x: nextX });
    rows.push({
      carets, top: y - Math.max(ascent, maxSize * 0.55),
      bottom: y + Math.max(descent, maxSize * 0.12), baseline: y,
    });
    if (!items.length) continue;

    const left = Math.min(x, ...items.map((glyph, i) => advances[i] - glyph.metrics.actualBoundingBoxLeft));
    const right = Math.max(x + lineWidth, ...items.map((glyph, i) => advances[i] + glyph.metrics.actualBoundingBoxRight));
    boxes.push({ left, right, top: y - ascent, bottom: y + descent });
    paintedLines.push({ items, advances, y, ascent, descent });
  }

  const frame = boxes.length ? {
    left: Math.min(...boxes.map((box) => box.left)),
    right: Math.max(...boxes.map((box) => box.right)),
    top: Math.min(...boxes.map((box) => box.top)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  } : null;
  const rotation = layer.rotation || 0;
  const layerScale = layer.scale || 1;
  const cx = frame ? (frame.left + frame.right) / 2 : 0;
  const cy = frame ? (frame.top + frame.bottom) / 2 : 0;
  const highlights = [];
  for (const { items, advances, y, ascent, descent } of paintedLines) {
    for (let start = 0; start < items.length;) {
      const highlight = items[start].highlight?.hex;
      const padding = items[start].padding;
      let end = start + 1;
      while (end < items.length && items[end].highlight?.hex === highlight
        && items[end].padding.every((side, index) => side === padding[index])) end++;
      if (highlight) {
        const [top, right, bottom, left] = padding;
        highlights.push({
          left: advances[start] - left, right: advances[end] + right,
          top: y - ascent - top, bottom: y + descent + bottom, color: highlight,
        });
      }
      start = end;
    }
  }

  function paint() {
    currentFont = undefined;
    if (frame) {
      context.save();
      context.translate(cx, cy);
      context.rotate(rotation);
      context.scale(layerScale, layerScale);
      context.translate(-cx, -cy);
    }

    for (const highlight of highlights) {
      context.fillStyle = highlight.color;
      context.fillRect(highlight.left, highlight.top, highlight.right - highlight.left, highlight.bottom - highlight.top);
    }

    for (const { items, advances, y } of paintedLines) {
      items.forEach((glyph, index) => {
        setFont(glyph.size, glyph.family);
        context.fillStyle = glyph.color.hex;
        const x = advances[index];
        if (!glyph.flipX && !glyph.flipY) {
          context.fillText(glyph.value, x, y);
          return;
        }
        // Reflect around this glyph's ink bounds so it keeps its position on the line.
        const { actualBoundingBoxLeft: left, actualBoundingBoxRight: right,
          actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = glyph.metrics;
        context.save();
        context.translate(x + (glyph.flipX ? right - left : 0), y + (glyph.flipY ? descent - ascent : 0));
        context.scale(glyph.flipX ? -1 : 1, glyph.flipY ? -1 : 1);
        context.fillText(glyph.value, 0, 0);
        context.restore();
      });
    }

    if (frame) context.restore();
  }

  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const corners = [...boxes, ...highlights].flatMap(({ left, top, right, bottom }) =>
    [[left, top], [right, top], [left, bottom], [right, bottom]].map(([x, y]) => {
      const dx = (x - cx) * layerScale;
      const dy = (y - cy) * layerScale;
      return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
    }));
  const bounds = corners.length ? {
    left: Math.min(...corners.map(({ x }) => x)), right: Math.max(...corners.map(({ x }) => x)),
    top: Math.min(...corners.map(({ y }) => y)), bottom: Math.max(...corners.map(({ y }) => y)),
  } : null;
  return { rows, frame, bounds, paint };
}

const identityFit = { scale: 1, x: 0, y: 0 };

function fitArtwork(bounds, width, height) {
  if (!bounds.length) return identityFit;
  const margin = Math.round(Math.min(width, height) * 0.05);
  const left = Math.min(...bounds.map((box) => box.left));
  const right = Math.max(...bounds.map((box) => box.right));
  const top = Math.min(...bounds.map((box) => box.top));
  const bottom = Math.max(...bounds.map((box) => box.bottom));
  const scale = Math.min(1, (width - 2 * margin) / Math.max(1, right - left),
    (height - 2 * margin) / Math.max(1, bottom - top));
  return {
    scale,
    x: Math.max(margin - left * scale, Math.min((width - width * scale) / 2, width - margin - right * scale)),
    y: Math.max(margin - top * scale, Math.min((height - height * scale) / 2, height - margin - bottom * scale)),
  };
}
