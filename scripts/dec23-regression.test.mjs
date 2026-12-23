import test from "node:test";
import assert from "node:assert/strict";
import { mediaSpec, MAX_UPLOAD_BYTES } from "../lib/admin/media-policy.ts";
import { eventFromRecord } from "../lib/event-record.ts";
import { formatEventDate, isUpcoming } from "../components/events-data.ts";

test("JPEG, JFIF, PNG and PDF upload formats", () => {
  assert.deepEqual(mediaSpec("photo.JFIF", 10, "image"), { ext: ".jpg", contentType: "image/jpeg" });
  assert.equal(mediaSpec("photo.PNG", 20, "image").contentType, "image/png");
  assert.equal(mediaSpec("sout.pdf", 20, "document").contentType, "application/pdf");
  assert.throws(() => mediaSpec("test.pdf", 10, "image"));
  assert.throws(() => mediaSpec("test.jpg", MAX_UPLOAD_BYTES + 1, "image"));
});
test("events from previous news collection get a usable page", () => {
  const event = eventFromRecord({ slug: "test", title: "Тест", publishedAt: "2027-01-03T00:00:00Z", image: "/test.jpg", aboutHtml: "<p>Описание</p>", externalUrl: "https://example.com" });
  assert.equal(event.slug, "test");
  assert.equal(event.date, "2027-01-03");
  assert.deepEqual(event.about, ["Описание"]);
  assert.equal(event.cover, "/test.jpg");
  assert.equal(isUpcoming(event, "2026-12-23"), true);
  assert.match(formatEventDate(event.date), /3 января 2027/);
});
test("partial event data does not crash rendering", () => {
  const event = eventFromRecord({ slug: "test", title: "Test", program: [null, { title: "topic", time: "09:00" }], photos: [null, "/photo.jpg"] });
  assert.equal(formatEventDate(event.date), "Дата уточняется");
  assert.equal(event.cover, "/ivs-mark-backing.svg");
  assert.deepEqual(event.program, [{ title: "topic", time: "09:00", speakers: [] }]);
  assert.deepEqual(event.photos, ["/photo.jpg"]);
});
