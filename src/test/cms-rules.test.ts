import { describe, expect, it } from "vitest";
import { enquirySchema, validateMenu } from "@/lib/cms/validation";
describe("Samaj CMS rules", () => {
  it("rejects an online booking navigation item", () => {
    expect(() => validateMenu("menu", "online-room-booking")).toThrow();
  });
  it("rejects public login navigation", () => {
    expect(() => validateMenu("menu", "login")).toThrow();
  });
  it("rejects registration navigation", () => {
    expect(() => validateMenu("menu", "register")).toThrow();
  });
  it("rejects a directory navigation item", () => {
    expect(() => validateMenu("menu", "directory")).toThrow();
  });
  it("accepts exactly the six approved navigation paths", () => {
    for (const slug of ["home", "about-us", "gallery", "news", "tariffs", "contact"])
      expect(() => validateMenu("menu", slug)).not.toThrow();
    expect(() => validateMenu("menu", "extra")).toThrow();
  });
  it("requires all five contact enquiry fields", () => {
    const input = {
      name: "Test visitor",
      mobile: "9321907770",
      email: "visitor@example.com",
      subject: "Accommodation enquiry",
      message: "Please share accommodation information.",
      website: "",
    };
    expect(enquirySchema.safeParse(input).success).toBe(true);
    for (const field of ["name", "mobile", "email", "subject", "message"]) {
      const invalid = { ...input, [field]: "" };
      expect(enquirySchema.safeParse(invalid).success).toBe(false);
    }
  });
  it("rejects a filled spam honeypot", () => {
    expect(
      enquirySchema.safeParse({
        name: "Test visitor",
        mobile: "9321907770",
        email: "visitor@example.com",
        subject: "Accommodation enquiry",
        message: "Please share accommodation information.",
        website: "spam.example",
      }).success,
    ).toBe(false);
  });
});
