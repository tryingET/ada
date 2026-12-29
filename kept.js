// MIT License
// Loads a file once and keeps it in the browser. A name that ends with .gz comes unpacked.
const NAME = "ada-1";

export async function kept(url, tell = () => {}) {
  url = String(url);
  const store = await globalThis.caches?.open(NAME).catch(() => null);
  const old = await store?.match(url).catch(() => null);
  if (old) {
    const all = await old.arrayBuffer();
    tell(all.byteLength);
    return all;
  }
  for (let go = 0; ; go++) {
    try {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url.split("/").pop()}: ${answer.status}`);
      let n = 0;
      const counted = answer.body.pipeThrough(new TransformStream({ transform(part, to) { tell((n += part.byteLength)); to.enqueue(part); } }));
      const open = url.endsWith(".gz") && !answer.headers.get("content-encoding") ? counted.pipeThrough(new DecompressionStream("gzip")) : counted;
      const all = await new Response(open).arrayBuffer();
      await store?.put(url, new Response(all)).catch(() => {}); // no room: it is loaded again next time
      return all;
    } catch (e) {
      if (go === 2) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (go + 1)));
    }
  }
}
