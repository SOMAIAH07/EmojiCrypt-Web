import { describe, expect, it } from "vitest";
import { validateFile } from "./routers";

describe("supported encrypted file types", () => {
  it("accepts exactly the supported file extensions and MIME types", () => {
    expect(validateFile("notes.txt", "text/plain").fileType).toBe("txt");
    expect(validateFile("brief.pdf", "application/pdf").fileType).toBe("pdf");
    expect(validateFile("deck.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document").fileType).toBe("docx");
    expect(validateFile("image.png", "image/png").fileType).toBe("png");
    expect(validateFile("photo.jpg", "image/jpeg").fileType).toBe("jpg");
    expect(validateFile("archive.zip", "application/zip").fileType).toBe("zip");
  });

  it("rejects every unsupported extension and mismatched MIME type", () => {
    expect(() => validateFile("script.js", "text/javascript")).toThrow();
    expect(() => validateFile("image.png", "image/jpeg")).toThrow();
    expect(() => validateFile("document.pdf", "application/zip")).toThrow();
  });
});
