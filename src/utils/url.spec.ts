import { describe, expect, it } from "vitest";
import { sanitizeExternalUrl } from "./url";

describe("sanitizeExternalUrl", () => {
    it("accepts valid https and http URLs and trims surrounding whitespace", () => {
        expect(
            sanitizeExternalUrl("https://github.com/ejdhindsa/unwreck-web"),
        ).toBe("https://github.com/ejdhindsa/unwreck-web");
        expect(
            sanitizeExternalUrl("  https://unwreck.dev/projects/api?tab=1#top  "),
        ).toBe("https://unwreck.dev/projects/api?tab=1#top");
        expect(sanitizeExternalUrl("http://example.com")).toBe(
            "http://example.com/",
        );
        expect(sanitizeExternalUrl("HTTPS://EXAMPLE.COM/path")).toBe(
            "https://example.com/path",
        );
    });

    it("rejects dangerous protocols", () => {
        expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
        expect(sanitizeExternalUrl("  JAVASCRIPT:alert(1)")).toBeNull();
        expect(
            sanitizeExternalUrl("data:text/html,<script>alert(1)</script>"),
        ).toBeNull();
        expect(sanitizeExternalUrl("vbscript:msgbox(1)")).toBeNull();
        expect(sanitizeExternalUrl("mailto:test@example.com")).toBeNull();
    });

    it("rejects schemeless hostnames, relative paths, and empty or nullish inputs", () => {
        expect(sanitizeExternalUrl("unwreck.dev")).toBeNull();
        expect(sanitizeExternalUrl("/projects/unwreck-web")).toBeNull();
        expect(sanitizeExternalUrl("./relative")).toBeNull();
        expect(sanitizeExternalUrl("//evil.example/path")).toBeNull();
        expect(sanitizeExternalUrl("")).toBeNull();
        expect(sanitizeExternalUrl("   ")).toBeNull();
        expect(sanitizeExternalUrl(null)).toBeNull();
        expect(sanitizeExternalUrl(undefined)).toBeNull();
    });
});
