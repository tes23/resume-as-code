import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const cvBuild = require("../scripts/build-cv.cjs");
const EXAMPLE = join(resolve(import.meta.dirname, ".."), "cv", "example");

const base = { person: { name: "T" } };
// The example data without website.engagements, so every engagement with site.stat becomes a card.
const allCards = (data: { website?: object }) => ({ ...data, website: { ...data.website, engagements: undefined } });

test("engagements without a site block give no website cards", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const plain = { ...allCards(data), engagements: data.engagements.map(({ site, ...e }: { site?: unknown }) => e) };
  assert.deepEqual(cvBuild.buildSiteData(plain, { dir: EXAMPLE }).engagements, []);
  assert.deepEqual(cvBuild.buildSiteData(base, { dir: EXAMPLE }).engagements, []);
});

test("without website.engagements the example shows every engagement as a card, one of them ongoing", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const eng = cvBuild.buildSiteData(allCards(data), { dir: EXAMPLE }).engagements;
  assert.equal(eng.length, data.engagements.length);
  assert.ok(eng.every((e: { stat: string; statLabel: string; org: string }) => e.stat && e.statLabel && e.org));
  assert.equal(eng.filter((e: { to: string }) => e.to === "present").length, 1);
});

test("engagements with a site block become cards in list order", () => {
  const data = {
    ...base,
    engagements: [
      { id: "a", title: "Alpha platform, Acme Corp", period: "2019–2025", text: "Full text A", site: { stat: "200+ users", stat_label: "in 38 countries", from: "2019", to: "2025" } },
      { id: "b", title: "Beta team", period: "2013–present", text: "Full text B", site: { stat: 14, stat_label: "engineers", from: "2013", to: "present" } },
      { id: "c", title: "No stat", period: "2020", text: "x", site: {} },
      { id: "d", title: "Hidden", period: "2021", text: "x", selected: false, site: { stat: "1" } },
    ],
  };
  const eng = cvBuild.buildSiteData(data, { dir: EXAMPLE }).engagements;
  assert.deepEqual(eng.map((e: { id: string }) => e.id), ["a", "b"]);
  assert.equal(eng[0].name, "Alpha platform");
  assert.equal(eng[0].org, "Acme Corp");
  assert.equal(eng[0].statLabel, "in 38 countries");
  assert.equal(eng[1].org, "");
  assert.equal(eng[1].stat, "14");
  assert.equal(eng[1].to, "present");
});

test("site.name and site.org override the title split", () => {
  const data = { ...base, engagements: [{ id: "a", title: "Long title, with a comma", period: "2020", text: "t", site: { stat: "1", name: "Short", org: "Org" } }] };
  const [e] = cvBuild.buildSiteData(data, { dir: EXAMPLE }).engagements;
  assert.equal(e.name, "Short");
  assert.equal(e.org, "Org");
});

test("the example picks and orders its cards with website.engagements", () => {
  const { data } = cvBuild.loadCv(EXAMPLE);
  const eng = cvBuild.buildSiteData(data, { dir: EXAMPLE }).engagements;
  assert.deepEqual(eng.map((e: { id: string }) => e.id), data.website.engagements);
});
