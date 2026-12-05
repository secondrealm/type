"use strict";

const pngTextEncoder = new TextEncoder();
const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const pngTextType = pngTextEncoder.encode("iTXt");
const pngCrcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return value;
});

function pngTextChunk(keyword, content) {
  const key = pngTextEncoder.encode(keyword);
  const text = pngTextEncoder.encode(content);
  // The zero bytes delimit the keyword, compression fields, and empty language fields.
  const payloadLength = key.length + 5 + text.length;
  const chunk = new Uint8Array(payloadLength + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, payloadLength);
  chunk.set(pngTextType, 4);
  chunk.set(key, 8);
  chunk.set(text, 8 + key.length + 5);

  let crc = 0xffffffff;
  for (let i = 4; i < chunk.length - 4; i++) {
    crc = pngCrcTable[(crc ^ chunk[i]) & 0xff] ^ (crc >>> 8);
  }
  view.setUint32(chunk.length - 4, crc ^ 0xffffffff);
  return chunk;
}

async function addPngMetadata(image, fields) {
  const data = new Uint8Array(await image.arrayBuffer());
  if (!pngSignature.every((byte, index) => byte === data[index])) {
    throw new Error("The browser did not produce a PNG.");
  }

  const view = new DataView(data.buffer);
  for (let offset = pngSignature.length; offset + 12 <= data.length;) {
    const length = view.getUint32(offset);
    const next = offset + length + 12;
    if (next > data.length) break;
    if (view.getUint32(offset + 4) === 0x49444154) { // IDAT
      const metadata = Object.entries(fields).map(([key, value]) => pngTextChunk(key, value));
      return new Blob([image.slice(0, offset), ...metadata, image.slice(offset)], { type: "image/png" });
    }
    offset = next;
  }
  throw new Error("The PNG contains no image data.");
}
