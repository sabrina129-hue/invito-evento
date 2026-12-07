import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import handler from "../api/photos.js";
import { event } from "../src/data/event.js";

const runPhotoRequest = async method => {
  const previousAvailableFrom = event.photos.availableFrom;
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  event.photos.availableFrom = "2999-01-01T00:00:00Z";

  try {
    await handler({ method, query: {}, body: {} }, response);
  } finally {
    event.photos.availableFrom = previousAvailableFrom;
  }

  return response;
};

test("photo gallery API stays closed before the configured opening time", async () => {
  const response = await runPhotoRequest("GET");

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.error, event.photos.lockedTitle);
});

test("photo uploads API stays closed before the configured opening time", async () => {
  const response = await runPhotoRequest("POST");

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.error, event.photos.lockedTitle);
});

test("photo API explains when the webhook returns HTML instead of JSON", async () => {
  const previousAvailableFrom = event.photos.availableFrom;
  const previousWebhookUrl = process.env.PHOTO_UPLOAD_WEBHOOK_URL;
  const previousSecret = process.env.PHOTO_UPLOAD_SECRET;
  const previousFetch = globalThis.fetch;
  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  event.photos.availableFrom = "";
  process.env.PHOTO_UPLOAD_WEBHOOK_URL = "https://photos.example.test/exec";
  process.env.PHOTO_UPLOAD_SECRET = "test-secret";
  globalThis.fetch = async () => new Response("<!doctype html><html><body>Unavailable</body></html>", {
    status: 503,
    headers: { "Content-Type": "text/html" },
  });

  try {
    await handler({ method: "GET", query: {}, body: {} }, response);
  } finally {
    event.photos.availableFrom = previousAvailableFrom;
    if (previousWebhookUrl === undefined) delete process.env.PHOTO_UPLOAD_WEBHOOK_URL;
    else process.env.PHOTO_UPLOAD_WEBHOOK_URL = previousWebhookUrl;
    if (previousSecret === undefined) delete process.env.PHOTO_UPLOAD_SECRET;
    else process.env.PHOTO_UPLOAD_SECRET = previousSecret;
    globalThis.fetch = previousFetch;
  }

  assert.equal(response.statusCode, 500);
  assert.match(response.body.details, /pagina HTML \(HTTP 503\) invece di JSON/);
});
