import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateSessionTicket,
  verifySessionTicket,
} from "../middleware/session-auth.js";
import {
  clearContactIdempotency,
  consumePowChallenge,
  getOrStoreContactIdempotency,
} from "../conversation-state/state-store.js";

describe("session-auth ticket verification", () => {
  it("accepts a freshly issued ticket bound to the matching IP", () => {
    const now = Date.now();
    const ticket = generateSessionTicket("sess_abc123", "203.0.113.10", now);
    const verified = verifySessionTicket(ticket, "203.0.113.10", now + 1000);
    assert.ok(verified);
    assert.equal(verified.sessionId, "sess_abc123");
    assert.equal(verified.ip, "203.0.113.10");
  });

  it("rejects a ticket when IP does not match", () => {
    const now = Date.now();
    const ticket = generateSessionTicket("sess_abc123", "203.0.113.10", now);
    assert.equal(verifySessionTicket(ticket, "198.51.100.4", now + 1000), null);
  });

  it("rejects an expired ticket (> 30 min old)", () => {
    const issued = Date.now() - 31 * 60 * 1000;
    const ticket = generateSessionTicket("sess_expired", "203.0.113.10", issued);
    assert.equal(verifySessionTicket(ticket, "203.0.113.10", Date.now()), null);
  });

  it("rejects a tampered signature", () => {
    const ticket = generateSessionTicket("sess_tamper", "203.0.113.10");
    const raw = Buffer.from(ticket, "base64").toString("utf8");
    const tampered = Buffer.from(`${raw}0`, "utf8").toString("base64");
    assert.equal(verifySessionTicket(tampered, "203.0.113.10"), null);
  });
});

describe("state-store replay and idempotency guards", () => {
  it("consumes a PoW challenge exactly once", async () => {
    const candidate = `challenge_seed_${Date.now()}:42`;
    const first = await consumePowChallenge(candidate, 60);
    const second = await consumePowChallenge(candidate, 60);
    assert.equal(first, true);
    assert.equal(second, false);
  });

  it("deduplicates contact submissions and allows retry after release", async () => {
    const hash = `dedup_test_${Date.now()}`;
    const first = await getOrStoreContactIdempotency(hash, "lead_1", 60);
    const dup = await getOrStoreContactIdempotency(hash, "lead_2", 60);
    assert.equal(first.replayed, false);
    assert.equal(first.id, "lead_1");
    assert.equal(dup.replayed, true);
    assert.equal(dup.id, "lead_1");

    await clearContactIdempotency(hash);
    const retry = await getOrStoreContactIdempotency(hash, "lead_3", 60);
    assert.equal(retry.replayed, false);
    assert.equal(retry.id, "lead_3");
  });
});
