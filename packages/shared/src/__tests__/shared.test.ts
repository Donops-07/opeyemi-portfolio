import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ContactSubmissionRequestSchema,
  canonicalizeQuery,
  sanitizeInteractionResponse,
} from "../index.js";

describe("canonicalizeQuery", () => {
  it("normalizes casing, punctuation, and stop words deterministically", () => {
    const a = canonicalizeQuery("How does ScrapZero work?");
    const b = canonicalizeQuery("  HOW   does   scrapzero work! ");
    assert.ok(a.length > 0);
    assert.equal(a, b);
  });
});

describe("sanitizeInteractionResponse", () => {
  it("preserves valid manifest anchors", () => {
    const out = sanitizeInteractionResponse(
      {
        sequenceId: 1,
        conversationId: "sess_test",
        assistant: { dialogue: "Check services.", emotion: "focused", animation: "idle" },
        action: {
          type: "NAVIGATE_AND_FOCUS",
          target: { route: "/", selector: "#section-client-services" },
        },
        suggestedReplies: [],
      },
      1,
      "sess_test"
    );
    assert.equal(out.action.target?.selector, "#section-client-services");
  });

  it("strips dead or hallucinated selectors not in site-manifest.json", () => {
    const out = sanitizeInteractionResponse(
      {
        sequenceId: 2,
        conversationId: "sess_test",
        assistant: { dialogue: "Redirecting.", emotion: "neutral", animation: "idle" },
        action: {
          type: "NAVIGATE_AND_FOCUS",
          target: { route: "/", selector: "#section-client-engagements" },
        },
        suggestedReplies: [],
      },
      2,
      "sess_test"
    );
    assert.equal(out.action.target?.selector, undefined);
  });
});

describe("ContactSubmissionRequestSchema", () => {
  it("normalizes email and maps 'client' persona to 'recruiter'", () => {
    const parsed = ContactSubmissionRequestSchema.safeParse({
      name: " Ada Lovelace ",
      email: "ADA@EXAMPLE.COM ",
      message: "Looking to scope a new business website for Q2.",
      persona: "client",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.email, "ada@example.com");
      assert.equal(parsed.data.persona, "recruiter");
    }
  });

  it("rejects messages shorter than 10 characters", () => {
    const parsed = ContactSubmissionRequestSchema.safeParse({
      name: "Ada",
      email: "ada@example.com",
      message: "hi",
      persona: "casual",
    });
    assert.equal(parsed.success, false);
  });
});
