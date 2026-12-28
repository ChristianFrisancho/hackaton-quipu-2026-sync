// QuipuApi over HTTP: the Python server (visualization/serve_3d.py) answers /api/*.json.
import { apiBase, resolveAssetUrl } from "./apiBase.js";

async function getJson(fetchImpl, url) {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

export function createQuipuApi(fetchImpl = (...args) => fetch(...args), base = apiBase()) {
  return {
    record: (key) => getJson(fetchImpl, resolveAssetUrl(`/api/${key}.json`, base)),
    catalog: () => getJson(fetchImpl, resolveAssetUrl("/api/catalog.json", base)),
    huanuco: () => getJson(fetchImpl, resolveAssetUrl("/api/huanuco.json", base)),
    huanucoRanking: () => getJson(fetchImpl, resolveAssetUrl("/api/huanuco-ranking.json", base)),
  };
}
