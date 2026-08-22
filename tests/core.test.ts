import { describe, expect, it } from "vitest";
import { normalizeBdPhone, maskPhone } from "../src/lib/phone";
import { generateOtp, hashOtp, isExpired, verifyOtpHash } from "../src/lib/otp";
import { parseListingsFromText } from "../src/lib/ocr";
import { csvRowsToDrafts, parseCsv, validateDraft } from "../src/lib/bulk";
import { canUseQuota, remainingQuota, UNLIMITED } from "../src/lib/plans";

describe("phone", () => {
  it("normalizes BD mobiles", () => {
    expect(normalizeBdPhone("+8801712345678")).toBe("01712345678");
    expect(normalizeBdPhone("01800000000")).toBe("01800000000");
    expect(normalizeBdPhone("123")).toBeNull();
  });
  it("masks", () => {
    expect(maskPhone("01712345678")).toBe("017****678");
  });
});

describe("otp", () => {
  it("hashes and verifies", () => {
    process.env.AUTH_SECRET = "test";
    process.env.DEMO_OTP = "654321";
    const code = generateOtp();
    expect(code).toBe("654321");
    const hash = hashOtp("01700000000", code);
    expect(verifyOtpHash("01700000000", code, hash)).toBe(true);
    expect(verifyOtpHash("01700000000", "000000", hash)).toBe(false);
  });
  it("detects expiry", () => {
    expect(isExpired(new Date(Date.now() - 1000))).toBe(true);
    expect(isExpired(new Date(Date.now() + 60_000))).toBe(false);
  });
});

describe("ocr parser", () => {
  it("splits catalog blocks", () => {
    const text = `Title: AC Servicing
Category: home-repair
Price: 800
District: Dhaka
Division: Dhaka
Description: Coil wash and gas check
---
Title: HSC English tutor
Category: tutoring
Price: 4000
Unit: month
District: Chattogram
Division: Chattogram
Description: Evening board coaching`;
    const drafts = parseListingsFromText(text);
    expect(drafts).toHaveLength(2);
    expect(drafts[0].title).toBe("AC Servicing");
    expect(drafts[0].priceFrom).toBe(800);
    expect(drafts[1].categorySlug).toBe("tutoring");
  });
});

describe("bulk csv", () => {
  it("parses rows", () => {
    const csv = `title,description,category,priceFrom
Generator,Silent genset,events,8000
,missing title,events,1`;
    const { drafts, errors } = csvRowsToDrafts(parseCsv(csv));
    expect(drafts).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(validateDraft(drafts[0])).toBeNull();
  });
});

describe("plans", () => {
  it("enforces quotas", () => {
    expect(canUseQuota(3, 3)).toBe(false);
    expect(canUseQuota(2, 3)).toBe(true);
    expect(canUseQuota(99, UNLIMITED)).toBe(true);
    expect(remainingQuota(4, 10)).toBe(6);
  });
});
