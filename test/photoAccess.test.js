import assert from "node:assert/strict";
import test from "node:test";

import { isPhotoAccessClosed } from "../src/lib/photoAccess.js";

const availableFrom = "2027-06-14T16:30:00+02:00";
const availableAt = Date.parse(availableFrom);

test("photo access stays closed before its configured opening time", () => {
  assert.equal(isPhotoAccessClosed(availableFrom, availableAt - 1), true);
});

test("photo access opens at the configured opening time", () => {
  assert.equal(isPhotoAccessClosed(availableFrom, availableAt), false);
});

test("photo access remains open after the configured opening time", () => {
  assert.equal(isPhotoAccessClosed(availableFrom, availableAt + 1), false);
});

test("an empty or invalid opening time leaves photo access open", () => {
  assert.equal(isPhotoAccessClosed("", availableAt - 1), false);
  assert.equal(isPhotoAccessClosed("not-a-date", availableAt - 1), false);
});
