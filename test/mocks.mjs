// Testler için sahte Jev (System One): her choice sorusunda durumla en çok ortak kelimesi olan seçeneği seçer ve
// olasılık dağılımı döner. Gerçek Jev'i taklit etmez; yalnızca akışı ve cevap biçimini sınamak içindir.
import http from "node:http";

const words = (s) => new Set((s || "").toLocaleLowerCase("tr").match(/[\p{L}\d]{4,}/gu) || []);

export function jevAnswer(body) {
  const stateWords = words(JSON.stringify(body.state));
  const answers = {};
  for (const [name, q] of Object.entries(body.questions || {})) {
    const ids = Object.keys(q.criteria || {});
    if (q.type !== "choice" || !ids.length) continue;
    // ortak kelime sayısı; eşitlikte ilk seçenek biraz öne çıkar. Olasılıklar softmax ile (gerçek modele benzer güven)
    const score = ids.map((id, i) => [...words(q.criteria[id])].filter((w) => stateWords.has(w)).length + (i === 0 ? 0.6 : 0));
    const ex = score.map((x) => Math.exp(1.6 * x));
    const sum = ex.reduce((a, b) => a + b, 0);
    const probabilities = Object.fromEntries(ids.map((id, i) => [id, +(ex[i] / sum).toFixed(3)]));
    const best = ids[score.indexOf(Math.max(...score))];
    answers[name] = { type: "choice", choice: best, confidence: probabilities[best], probabilities };
  }
  return { model: body.model || "mock-jev", answers, usage: { input_tokens: 0, output_tokens: 0 } };
}

const readBody = async (req) => {
  let raw = "";
  for await (const c of req) raw += c;
  return JSON.parse(raw || "{}");
};
const json = (res, status, obj) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
};

export function startJev(port = 8787, { key = "test-jev" } = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method !== "POST" || !req.url.endsWith("/v1/systemone")) return json(res, 404, {});
    if (server.mode === "down") return json(res, 500, { error: { message: "down" } });
    if (req.headers.authorization !== `Bearer ${key}`) return json(res, 401, { error: { message: "invalid api key" } });
    const body = await readBody(req);
    server.lastRequest = body;
    (server.requests ||= []).push(body);
    const cevap = jevAnswer(body);
    server.ayarla?.(body, cevap); // testler belirli cevapları değiştirebilir (ör. türü "mesaj" yapmak)
    json(res, 200, cevap);
  });
  server.mode = "ok";
  return new Promise((r) => server.listen(port, "127.0.0.1", () => r(server)));
}
