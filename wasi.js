// MIT License
// The little of WASI that the compiler and the programs need: files in memory, a clock, text out.

class Exit extends Error {
  constructor(code) {
    super(`exit ${code}`);
    this.code = code;
  }
}

class Wasi {
  constructor(args = [], files = new Map()) {
    this.args = args.map((a) => new TextEncoder().encode(`${a}\0`));
    this.files = files; // absolute path -> {data, size}
    this.fds = new Map([[3, { path: "/", dir: true }]]);
    this.text = "";
    this.utf8 = new TextDecoder();
  }

  imports(module) {
    const wasi_snapshot_preview1 = {};
    for (const { module: from, name } of WebAssembly.Module.imports(module)) {
      if (from !== "wasi_snapshot_preview1") throw new Error(`unknown import ${from}`);
      const ours = /^(args|environ|clock|random|sched|proc|fd|path)_/.test(name) && Wasi.prototype[name];
      wasi_snapshot_preview1[name] = ours ? this[name].bind(this) : () => 52; // not supported
    }
    return { wasi_snapshot_preview1 };
  }

  get view() {
    return new DataView(this.memory.buffer);
  }
  bytes(at, n) {
    return new Uint8Array(this.memory.buffer, at, n);
  }
  path(fd, at, n) {
    const parts = [];
    const base = this.fds.get(fd)?.path ?? "/";
    for (const p of `${base}/${this.utf8.decode(this.bytes(at, n))}`.split("/"))
      if (p === "..") parts.pop();
      else if (p && p !== ".") parts.push(p);
    return `/${parts.join("/")}`;
  }
  isDir(path) {
    if (path === "/" || path === "/tmp") return true;
    for (const name of this.files.keys()) if (name.startsWith(`${path}/`)) return true;
    return false;
  }

  strings(list, table, at) {
    for (const s of list) {
      this.view.setUint32(table, at, true);
      this.bytes(at, s.length).set(s);
      table += 4;
      at += s.length;
    }
    return 0;
  }
  args_sizes_get(count, size) {
    this.view.setUint32(count, this.args.length, true);
    this.view.setUint32(size, this.args.reduce((n, a) => n + a.length, 0), true);
    return 0;
  }
  args_get(table, at) {
    return this.strings(this.args, table, at);
  }
  environ_sizes_get(count, size) {
    this.view.setUint32(count, 0, true);
    this.view.setUint32(size, 0, true);
    return 0;
  }
  environ_get() {
    return 0;
  }
  clock_time_get(id, _precision, out) {
    const ms = id === 0 ? Date.now() : performance.now();
    this.view.setBigUint64(out, BigInt(Math.round(ms * 1e6)), true);
    return 0;
  }
  random_get(at, n) {
    for (let i = 0; i < n; i += 65536) crypto.getRandomValues(this.bytes(at + i, Math.min(65536, n - i)));
    return 0;
  }
  sched_yield() {
    return 0;
  }
  proc_exit(code) {
    throw new Exit(code);
  }

  fd_prestat_get(fd, out) {
    if (fd !== 3) return 8;
    this.view.setUint32(out, 0, true);
    this.view.setUint32(out + 4, 1, true);
    return 0;
  }
  fd_prestat_dir_name(fd, at) {
    if (fd !== 3) return 8;
    this.bytes(at, 1)[0] = 47;
    return 0;
  }
  fd_fdstat_get(fd, out) {
    const f = this.fds.get(fd);
    if (fd > 2 && !f) return 8;
    this.bytes(out, 24).fill(0);
    this.view.setUint8(out, fd < 3 ? 2 : f.dir ? 3 : 4);
    this.view.setBigUint64(out + 8, ~0n, true);
    this.view.setBigUint64(out + 16, ~0n, true);
    return 0;
  }
  fd_fdstat_set_flags() {
    return 0;
  }
  stat(out, path) {
    const file = this.files.get(path);
    if (!file && !this.isDir(path)) return 44;
    let ino = 7;
    for (let i = 0; i < path.length; i++) ino = (ino * 31 + path.charCodeAt(i)) >>> 0;
    this.bytes(out, 64).fill(0);
    this.view.setBigUint64(out, 1n, true);
    this.view.setBigUint64(out + 8, BigInt(ino), true);
    this.view.setUint8(out + 16, file ? 4 : 3);
    this.view.setBigUint64(out + 24, 1n, true);
    this.view.setBigUint64(out + 32, BigInt(file ? file.size : 0), true);
    return 0;
  }
  fd_filestat_get(fd, out) {
    if (fd < 3) {
      this.bytes(out, 64).fill(0);
      this.view.setUint8(out + 16, 2);
      return 0;
    }
    const f = this.fds.get(fd);
    return f ? this.stat(out, f.path) : 8;
  }
  path_filestat_get(fd, _flags, at, n, out) {
    return this.stat(out, this.path(fd, at, n));
  }
  fd_filestat_set_size(fd, size) {
    const f = this.fds.get(fd)?.file;
    if (!f) return 8;
    this.room(f, Number(size));
    f.size = Number(size);
    return 0;
  }

  path_open(dir, _flags, at, n, how, _rights, _inherit, fdflags, out) {
    const path = this.path(dir, at, n);
    let file = this.files.get(path);
    const isDir = !file && this.isDir(path);
    if (how & 2 && !isDir) return file ? 54 : 44;
    if (how & 1 && how & 4 && (file || isDir)) return 20;
    if (!file && !isDir) {
      if (!(how & 1)) return 44;
      this.files.set(path, (file = { data: new Uint8Array(0), size: 0 }));
    }
    if (file && how & 8) file.size = 0;
    let fd = 4;
    while (this.fds.has(fd)) fd++;
    this.fds.set(fd, { path, file, dir: isDir, at: 0, append: fdflags & 1 });
    this.view.setUint32(out, fd, true);
    return 0;
  }
  fd_close(fd) {
    return this.fds.delete(fd) ? 0 : 8;
  }
  fd_renumber(from, to) {
    this.fds.set(to, this.fds.get(from));
    this.fds.delete(from);
    return 0;
  }
  path_rename(a, at, n, b, to, m) {
    const from = this.path(a, at, n);
    if (!this.files.has(from)) return 44;
    this.files.set(this.path(b, to, m), this.files.get(from));
    this.files.delete(from);
    return 0;
  }
  path_unlink_file(dir, at, n) {
    return this.files.delete(this.path(dir, at, n)) ? 0 : 44;
  }
  fd_readdir(fd, _at, _n, _cookie, used) {
    this.view.setUint32(used, 0, true); // the compiler looks for files by name only
    return this.fds.has(fd) ? 0 : 8;
  }

  each(iovs, count, f) {
    let total = 0;
    for (let i = 0; i < count; i++) {
      const n = f(this.bytes(this.view.getUint32(iovs + 8 * i, true), this.view.getUint32(iovs + 8 * i + 4, true)));
      total += n;
    }
    return total;
  }
  room(file, size) {
    if (size <= file.data.length) return;
    const more = new Uint8Array(Math.max(size, 2 * file.data.length, 4096));
    more.set(file.data.subarray(0, file.size));
    file.data = more;
  }
  read(file, at, iovs, count) {
    return this.each(iovs, count, (to) => {
      const part = file.data.subarray(at, Math.min(file.size, at + to.length));
      to.set(part);
      at += part.length;
      return part.length;
    });
  }
  write(file, at, iovs, count) {
    return this.each(iovs, count, (from) => {
      this.room(file, at + from.length);
      file.data.set(from, at);
      at += from.length;
      file.size = Math.max(file.size, at);
      return from.length;
    });
  }
  fd_read(fd, iovs, count, out) {
    const f = this.fds.get(fd);
    if (fd > 2 && !f?.file) return 8;
    const n = f ? this.read(f.file, f.at, iovs, count) : 0;
    if (f) f.at += n;
    this.view.setUint32(out, n, true);
    return 0;
  }
  fd_pread(fd, iovs, count, at, out) {
    const f = this.fds.get(fd);
    if (!f?.file) return 8;
    this.view.setUint32(out, this.read(f.file, Number(at), iovs, count), true);
    return 0;
  }
  fd_write(fd, iovs, count, out) {
    const f = this.fds.get(fd);
    if (fd > 2 && !f?.file) return 8;
    let n;
    if (fd < 3) {
      n = this.each(iovs, count, (from) => {
        if (this.text.length < 1 << 20) this.text += this.utf8.decode(from, { stream: true });
        return from.length;
      });
    } else {
      if (f.append) f.at = f.file.size;
      n = this.write(f.file, f.at, iovs, count);
      f.at += n;
    }
    this.view.setUint32(out, n, true);
    return 0;
  }
  fd_pwrite(fd, iovs, count, at, out) {
    const f = this.fds.get(fd);
    if (!f?.file) return 8;
    this.view.setUint32(out, this.write(f.file, Number(at), iovs, count), true);
    return 0;
  }
  fd_seek(fd, by, whence, out) {
    const f = this.fds.get(fd);
    if (!f?.file) return fd < 3 ? 70 : 8;
    f.at = Number(by) + (whence === 1 ? f.at : whence === 2 ? f.file.size : 0);
    this.view.setBigUint64(out, BigInt(f.at), true);
    return 0;
  }
}

export { Exit, Wasi };
