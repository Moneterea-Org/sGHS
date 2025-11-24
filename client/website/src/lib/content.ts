import contentEn from "../../../content/website/en.json";

type ContentType = typeof contentEn;

// Type-safe content accessor
export function getContent(locale: string = "en"): ContentType {
  // For now, only English is supported
  // In the future, you can import other locales dynamically
  switch (locale) {
    case "en":
      return contentEn as ContentType;
    default:
      return contentEn as ContentType;
  }
}

// Helper function to get nested content by path
export function getContentByPath(
  path: string,
  locale: string = "en"
): string {
  const content = getContent(locale);
  const keys = path.split(".");
  let current: any = content;

  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = current[key];
    } else {
      console.warn(`Content path not found: ${path}`);
      return path; // Return the path as fallback
    }
  }

  return typeof current === "string" ? current : path;
}

// Export content for direct access
export const content = getContent();

