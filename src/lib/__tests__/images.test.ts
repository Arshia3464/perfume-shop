import { describe, expect, it } from "vitest";
import { extractS3Key, resolveImageUrl } from "@/lib/images";

describe("resolveImageUrl", () => {
  const endpoint = "http://localhost:9000/";
  const bucket = "perfumes";

  it("returns null for empty or nullish inputs", () => {
    expect(resolveImageUrl(null, endpoint, bucket)).toBeNull();
    expect(resolveImageUrl(undefined, endpoint, bucket)).toBeNull();
    expect(resolveImageUrl("   ", endpoint, bucket)).toBeNull();
  });

  it("preserves external, blob, and data URLs", () => {
    const external = "https://images.unsplash.com/photo-123";
    expect(resolveImageUrl(external, endpoint, bucket)).toBe(external);
    expect(resolveImageUrl("blob:http://localhost/abc", endpoint, bucket)).toBe(
      "blob:http://localhost/abc",
    );
    expect(resolveImageUrl("data:image/png;base64,AAA", endpoint, bucket)).toBe(
      "data:image/png;base64,AAA",
    );
  });

  it("builds full S3 URLs from object keys without slash duplication", () => {
    expect(resolveImageUrl("bottle.webp", endpoint, bucket)).toBe(
      "http://localhost:9000/perfumes/bottle.webp",
    );
    expect(resolveImageUrl("/bottle.webp", endpoint, bucket)).toBe(
      "http://localhost:9000/perfumes/bottle.webp",
    );
  });

  it("handles legacy bucket-prefixed keys without doubling the bucket segment", () => {
    expect(resolveImageUrl("perfumes/banner.png", endpoint, bucket)).toBe(
      "http://localhost:9000/perfumes/banner.png",
    );
  });
});

describe("extractS3Key", () => {
  it("ignores external and browser URLs", () => {
    expect(
      extractS3Key("https://images.unsplash.com/photo-123", "perfumes"),
    ).toBeNull();
    expect(extractS3Key("blob:http://localhost/abc", "perfumes")).toBeNull();
  });

  it("extracts the object key and strips legacy bucket prefix", () => {
    expect(extractS3Key("123-abc.png", "perfumes")).toBe("123-abc.png");
    expect(extractS3Key("perfumes/123-abc.png", "perfumes")).toBe("123-abc.png");
    expect(extractS3Key("/perfumes/123-abc.png", "perfumes")).toBe(
      "123-abc.png",
    );
  });
});
