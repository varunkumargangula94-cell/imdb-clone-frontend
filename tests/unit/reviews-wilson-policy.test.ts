import { describe, expect, it } from "vitest";
import {
  computeWordDiff,
  controversialScore,
  moderateReviewContent,
  wilsonScore,
} from "@/lib/reviews/wilson";
import { evaluatePolicy } from "@/lib/security/policy";
import { signImageParams, verifyImageSignature } from "@/lib/security/image-signing";

describe("Reviews, Security Policy & Signed Image Optimization", () => {
  it("ranks high-confidence reviews above single-vote reviews with Wilson score", () => {
    const oneUp = wilsonScore(1, 0);
    const fiftyUp = wilsonScore(50, 2);
    expect(fiftyUp).toBeGreaterThan(oneUp);
    expect(controversialScore(20, 20)).toBeGreaterThan(controversialScore(40, 1));
  });

  it("sanitizes profanity and blocks excessive spam links", () => {
    const res = moderateReviewContent("Total spammer movie");
    expect(res.flaggedTerms).toContain("spammer");
    expect(res.clean).toContain("*******");
    expect(res.blocked).toBe(false);

    const spam = moderateReviewContent(
      "https://a.com https://b.com https://c.com"
    );
    expect(spam.blocked).toBe(true);
  });

  it("computes word-level diffs for review edit revision history", () => {
    const diff = computeWordDiff("Great film overall", "Great sci-fi film overall");
    expect(diff.some((d) => d.op === "add" && d.text === "sci-fi")).toBe(true);
  });

  it("enforces Firestore-parity RBAC policy rules", () => {
    expect(evaluatePolicy({ role: "anonymous" }, "actor", "read").allowed).toBe(true);
    expect(evaluatePolicy({ role: "anonymous" }, "review", "create").allowed).toBe(false);
    expect(
      evaluatePolicy({ userId: "u1", role: "user" }, "review", "update", "u2").allowed
    ).toBe(false);
    expect(
      evaluatePolicy({ userId: "mod", role: "moderator" }, "review", "update", "u2").allowed
    ).toBe(true);
  });

  it("signs and verifies Edge image URLs with HMAC-SHA256", async () => {
    const src = "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d";
    const sig = await signImageParams({ src, w: 420, q: 82 });
    expect(await verifyImageSignature({ src, w: 420, q: 82, sig })).toBe(true);
    expect(await verifyImageSignature({ src, w: 999, q: 82, sig })).toBe(false);
  });
});
