// MIT License
// Loads a file once and keeps it in the browser. A name that ends with .gz comes unpacked.
import { VERSIONS } from "./versions.js?v=84c05f6cab";

const NAME = "ada-1";

export async function kept(url, tell = () => {}) {
  url = String(url);
  const plain = url.split("?")[0], version = VERSIONS[plain.split("/").pop()];
  if (version) url = `${plain}?v=${version}`;
  let store = null;
  try {
    store = await caches.open(NAME);
  } catch {} // inside a post nothing can be kept
  const old = await store?.match(url).catch(() => null);
  if (old) {
    const all = await old.arrayBuffer();
    tell(all.byteLength);
    return all;
  }
  for (let go = 0; ; go++) {
    try {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${plain.split("/").pop()}: ${answer.status}`);
      let n = 0;
      const counted = answer.body.pipeThrough(new TransformStream({ transform(part, to) { tell((n += part.byteLength)); to.enqueue(part); } }));
      const open = plain.endsWith(".gz") && !answer.headers.get("content-encoding") ? counted.pipeThrough(new DecompressionStream("gzip")) : counted;
      const all = await new Response(open).arrayBuffer();
      for (const old of (await store?.keys().catch(() => [])) ?? []) if (old.url.split("?")[0] === plain && old.url !== url) await store.delete(old);
      await store?.put(url, new Response(all)).catch(() => {}); // no room: it is loaded again next time
      return all;
    } catch (e) {
      if (go === 2) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (go + 1)));
    }
  }
}
