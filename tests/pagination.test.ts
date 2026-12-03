import { test } from "node:test";
import assert from "node:assert/strict";
import { blogPageHref, paginate } from "../src/lib/pagination.ts";

test("blogPageHref keeps page 1 on /blog and moves later pages to /blog/page/n", () => {
  assert.equal(blogPageHref(1), "/blog");
  assert.equal(blogPageHref(0), "/blog");
  assert.equal(blogPageHref(2), "/blog/page/2");
});

test("paginate splits 7 posts into pages of 5 and 2", () => {
  const items = Array.from({ length: 7 }, (_, i) => i + 1);
  const first = paginate(items, { page: 1, pageSize: 5 });
  const second = paginate(items, { page: 2, pageSize: 5 });
  assert.deepEqual(first.items, [1, 2, 3, 4, 5]);
  assert.deepEqual(second.items, [6, 7]);
  assert.equal(first.pagination.totalPages, 2);
  assert.equal(first.pagination.hasNextPage, true);
  assert.equal(second.pagination.hasNextPage, false);
  assert.equal(second.pagination.hasPreviousPage, true);
});
