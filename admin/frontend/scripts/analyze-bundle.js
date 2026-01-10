#!/usr/bin/env node

/**
 * Bundle size analysis script
 * Analyzes bundle sizes and reports on large dependencies
 * 
 * Usage: node scripts/analyze-bundle.js
 */

const fs = require("fs");
const path = require("path");

const BUNDLE_SIZE_LIMITS = {
  // Maximum recommended bundle sizes (in KB)
  initial: 200, // Initial JS bundle
  total: 500, // Total JS bundle
  chunk: 100, // Individual chunk
};

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

function analyzeBundle() {
  const buildDir = path.join(process.cwd(), ".next");
  const staticDir = path.join(buildDir, "static");

  if (!fs.existsSync(buildDir)) {
    console.error("❌ Build directory not found. Run 'npm run build' first.");
    process.exit(1);
  }

  console.log("📦 Analyzing bundle sizes...\n");

  // Analyze chunks
  const chunksDir = path.join(staticDir, "chunks");
  if (fs.existsSync(chunksDir)) {
    const chunks = fs.readdirSync(chunksDir);
    const jsChunks = chunks.filter((file) => file.endsWith(".js"));

    let totalSize = 0;
    const chunkSizes = [];

    jsChunks.forEach((chunk) => {
      const chunkPath = path.join(chunksDir, chunk);
      const stats = fs.statSync(chunkPath);
      const sizeInKB = stats.size / 1024;
      totalSize += stats.size;
      chunkSizes.push({ name: chunk, size: stats.size, sizeInKB });
    });

    // Sort by size (largest first)
    chunkSizes.sort((a, b) => b.size - a.size);

    console.log("📊 Bundle Analysis Results:\n");
    console.log(`Total JS Size: ${formatBytes(totalSize)}\n`);

    console.log("Top 10 Largest Chunks:");
    chunkSizes.slice(0, 10).forEach((chunk, index) => {
      const status =
        chunk.sizeInKB > BUNDLE_SIZE_LIMITS.chunk ? "⚠️" : "✅";
      console.log(
        `${index + 1}. ${status} ${chunk.name}: ${formatBytes(chunk.size)}`
      );
    });

    // Check for oversized chunks
    const oversizedChunks = chunkSizes.filter(
      (chunk) => chunk.sizeInKB > BUNDLE_SIZE_LIMITS.chunk
    );
    if (oversizedChunks.length > 0) {
      console.log(
        `\n⚠️  Warning: ${oversizedChunks.length} chunks exceed ${BUNDLE_SIZE_LIMITS.chunk}KB limit`
      );
    }

    // Check total size
    const totalSizeInKB = totalSize / 1024;
    if (totalSizeInKB > BUNDLE_SIZE_LIMITS.total) {
      console.log(
        `\n⚠️  Warning: Total bundle size (${formatBytes(totalSize)}) exceeds ${BUNDLE_SIZE_LIMITS.total}KB limit`
      );
    } else {
      console.log(`\n✅ Total bundle size is within limits`);
    }
  } else {
    console.log("⚠️  Chunks directory not found");
  }

  // Analyze pages
  const pagesDir = path.join(buildDir, "server", "app");
  if (fs.existsSync(pagesDir)) {
    console.log("\n📄 Page Bundle Sizes:");
    analyzePages(pagesDir);
  }
}

function analyzePages(dir, prefix = "") {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  entries.forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      analyzePages(fullPath, `${prefix}/${entry.name}`);
    } else if (entry.name === "page.js" || entry.name === "page.jsx") {
      const stats = fs.statSync(fullPath);
      const sizeInKB = stats.size / 1024;
      const route = prefix || "/";
      console.log(`  ${route}: ${formatBytes(stats.size)}`);
    }
  });
}

// Run analysis
analyzeBundle();

