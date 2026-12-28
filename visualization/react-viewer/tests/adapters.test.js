// The adapters that need no browser: each serves a port (src/application/ports.js) and is tested through a fake.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createQuipuApi } from "../src/adapters/http/quipuApi.js";
import { resolveAssetUrl } from "../src/adapters/http/apiBase.js";
import { createThemeStore } from "../src/adapters/storage/themeStore.js";

const respond =
  (body, ok = true, status = 200) =>
  async () => ({ ok, status, statusText: ok ? "OK" : "Not Found", json: async () => body });

test("QuipuApi asks the right addresses and returns the parsed JSON", async () => {
  const asked = [];
  const api = createQuipuApi(async (url) => {
    asked.push(url);
    return { ok: true, json: async () => ({ url }) };
  });
  assert.deepEqual(await api.record("QU0001_KH0002"), { url: "/api/QU0001_KH0002.json" });
  assert.deepEqual(await api.catalog(), { url: "/api/catalog.json" });
  assert.deepEqual(await api.huanuco(), { url: "/api/huanuco.json" });
  assert.deepEqual(await api.huanucoRanking(), { url: "/api/huanuco-ranking.json" });
  assert.equal(asked.length, 4);
});

test("resolveAssetUrl and QuipuApi support an explicit backend origin", async () => {
  const api = createQuipuApi(async (url) => ({ ok: true, json: async () => ({ url }) }), "https://api.example.com");
  assert.deepEqual(await api.catalog(), { url: "https://api.example.com/api/catalog.json" });
  assert.deepEqual(await api.huanucoRanking(), { url: "https://api.example.com/api/huanuco-ranking.json" });
  assert.equal(
    resolveAssetUrl("QU0150_KH0154.glb", "https://api.example.com"),
    "https://api.example.com/QU0150_KH0154.glb",
  );
  assert.equal(resolveAssetUrl("/huanuco-all.glb", ""), "/huanuco-all.glb");
  assert.equal(
    resolveAssetUrl("https://cdn.example.com/a.glb", "https://api.example.com"),
    "https://cdn.example.com/a.glb",
  );
});

test("QuipuApi rejects with the reason instead of returning something half-formed", async () => {
  const api = createQuipuApi(respond(null, false, 404));
  await assert.rejects(() => api.record("QU9999_KH9999"), /404 Not Found/);
  await assert.rejects(() => api.huanuco(), /404/);
  await assert.rejects(() => api.huanucoRanking(), /404/);
});

test("ThemeStore remembers the choice and falls back to light", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const store = createThemeStore(storage);
  assert.equal(store.get(), "light");
  store.set("dark");
  assert.equal(store.get(), "dark");
  data.set("quipu-theme", "something else");
  assert.equal(store.get(), "light"); // an unknown value is not a theme
  assert.equal(createThemeStore(null).get(), "light"); // no storage at all
});
