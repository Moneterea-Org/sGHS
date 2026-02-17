import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

// Content directory is at the root of the monorepo
// From admin/frontend, we need to go up two levels to reach the root
// process.cwd() returns admin/frontend, so ../.. gets us to root
const CONTENT_DIR = path.join(process.cwd(), "..", "..", "content");
const ROOT_DIR = path.join(process.cwd(), "..", "..");

// Map content types to their frontend destinations
const CONTENT_TYPE_MAP: Record<string, { frontend: string; source: string }> = {
  frontend: {
    frontend: "client",
    source: "frontend",
  },
  backend: {
    frontend: "admin",
    source: "backend",
  },
  website: {
    frontend: "website",
    source: "website",
  },
};

/**
 * Sync content file to the appropriate frontend project
 */
async function syncContentToFrontend(contentType: string, locale: string) {
  const mapping = CONTENT_TYPE_MAP[contentType];
  if (!mapping) {
    console.warn(`No mapping found for contentType: ${contentType}`);
    return;
  }

  try {
    const sourceFile = path.join(CONTENT_DIR, mapping.source, `${locale}.json`);
    let destinationDir: string;
    let destinationFile: string;

    if (mapping.frontend === "website") {
      destinationDir = path.join(ROOT_DIR, "client", "website", "src", "content");
    } else if (mapping.frontend === "admin") {
      destinationDir = path.join(ROOT_DIR, "admin", "frontend", "src", "content");
    } else {
      destinationDir = path.join(ROOT_DIR, "client", "frontend", "src", "content");
    }

    destinationFile = path.join(destinationDir, `${locale}.json`);

    // Ensure destination directory exists
    await fs.mkdir(destinationDir, { recursive: true });

    // Copy file
    await fs.copyFile(sourceFile, destinationFile);
    console.log(`✓ Synced ${contentType}/${locale}.json to ${mapping.frontend} frontend`);
  } catch (error) {
    console.error(`Failed to sync content for ${contentType}:`, error);
    // Don't throw - sync failure shouldn't break the save operation
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ contentType: string }> }
) {
  try {
    const { contentType } = await params;
    const locale = request.nextUrl.searchParams.get("locale") || "en";
    
    const filePath = path.join(CONTENT_DIR, contentType, `${locale}.json`);
    
    // Check if file exists
    try {
      const fileContent = await fs.readFile(filePath, "utf-8");
      const content = JSON.parse(fileContent);
      return NextResponse.json({ success: true, content });
    } catch (error) {
      // File doesn't exist, return empty structure
      return NextResponse.json({ 
        success: true, 
        content: {} 
      });
    }
  } catch (error) {
    console.error("Error reading content:", error);
    return NextResponse.json(
      { success: false, error: "Failed to read content" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ contentType: string }> }
) {
  try {
    const { contentType } = await params;
    const body = await request.json();
    const { locale = "en", content } = body;

    if (!content) {
      return NextResponse.json(
        { success: false, error: "Content is required" },
        { status: 400 }
      );
    }

    const contentTypeDir = path.join(CONTENT_DIR, contentType);
    const filePath = path.join(contentTypeDir, `${locale}.json`);

    // Ensure directory exists
    await fs.mkdir(contentTypeDir, { recursive: true });

    // Write content to file
    await fs.writeFile(filePath, JSON.stringify(content, null, 2), "utf-8");

    // Sync to frontend project for HMR
    await syncContentToFrontend(contentType, locale);

    return NextResponse.json({ 
      success: true, 
      message: "Content saved successfully",
      path: filePath 
    });
  } catch (error) {
    console.error("Error saving content:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save content" },
      { status: 500 }
    );
  }
}

