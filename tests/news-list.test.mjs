import test from "node:test";
import assert from "node:assert/strict";
import { loadNews, newsListState } from "../lib/news-list.ts";

const demo = () => ({ ok: true, data: [{ id: "1", title: "Демо" }] });

test("a signed-in client gets the answer of the server as it is, never the demo news", async () => {
  for (const answer of [{ ok: true, data: [] }, { ok: false, error: "Не удалось загрузить новости" }]) {
    assert.equal(await loadNews(false, { demo, load: async () => answer }), answer);
  }
});

test("a guest gets the demo news without a request", async (t) => {
  const load = t.mock.fn(async () => ({ ok: true, data: [] }));
  assert.deepEqual(await loadNews(true, { demo, load }), demo());
  assert.equal(load.mock.callCount(), 0);
});

test("the place of the feed: loading, then an error, an empty state or the news", () => {
  const state = (count, loading, error = null) => newsListState({ count, loading, error });
  assert.equal(state(0, true), "loading");
  assert.equal(state(0, false), "empty");
  assert.equal(state(0, false, "Не удалось загрузить новости"), "error");
  assert.equal(state(2, false), "ready");
});

test("the news already shown stay while they are refreshed and when the refresh fails", () => {
  assert.equal(newsListState({ count: 2, loading: true, error: null }), "ready");
  assert.equal(newsListState({ count: 2, loading: false, error: "Не удалось загрузить новости" }), "ready");
});
