import fs from "fs/promises";
import path from "path";

// Content directory is at the root of the monorepo
// From admin/frontend, we need to go up two levels to reach the root
// process.cwd() returns admin/frontend, so ../.. gets us to root
const CONTENT_DIR = path.join(process.cwd(), "..", "..", "content");

interface ContentNode {
  [key: string]: string | ContentNode;
}

/**
 * Server-side service for fetching content data
 * This runs in Server Components and reads directly from the file system
 */
export const contentServerService = {
  /**
   * Get content for a specific content type and locale (server-side)
   */
  getContent: async (
    contentType: string,
    locale: string = "en"
  ): Promise<ContentNode> => {
    try {
      const filePath = path.join(CONTENT_DIR, contentType, `${locale}.json`);

      // Check if file exists
      try {
        const fileContent = await fs.readFile(filePath, "utf-8");
        const content = JSON.parse(fileContent);
        return content;
      } catch (error) {
        // File doesn't exist, return empty structure
        return {};
      }
    } catch (error) {
      console.error("Error reading content:", error);
      // Return empty structure on error
      return {};
    }
  },
};

