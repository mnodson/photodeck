#!/usr/bin/env node
/**
 * Build script for PhotoDeck Lightroom Classic plugin
 * Increments build number and creates zip package
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PLUGIN_DIR = path.join(__dirname, '..', 'PhotoDeckUploader.lrplugin');
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'downloads');
const INFO_FILE = path.join(PLUGIN_DIR, 'Info.lua');
const OUTPUT_ZIP = path.join(OUTPUT_DIR, 'PhotoDeckUploader.lrplugin.zip');

// Parse version from Info.lua
function parseVersion(content) {
  const match = content.match(/VERSION\s*=\s*\{\s*major\s*=\s*(\d+)\s*,\s*minor\s*=\s*(\d+)\s*,\s*revision\s*=\s*(\d+)\s*,\s*build\s*=\s*(\d+)\s*\}/);
  if (!match) {
    throw new Error('Could not parse VERSION from Info.lua');
  }
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    revision: parseInt(match[3], 10),
    build: parseInt(match[4], 10)
  };
}

// Format version object back to Lua
function formatVersion(version) {
  return `VERSION = { major = ${version.major}, minor = ${version.minor}, revision = ${version.revision}, build = ${version.build} }`;
}

// Main build function
function build() {
  console.log('Building PhotoDeck Lightroom Plugin...\n');

  // Read Info.lua
  let infoContent = fs.readFileSync(INFO_FILE, 'utf8');

  // Parse current version
  const version = parseVersion(infoContent);
  const oldVersion = `${version.major}.${version.minor}.${version.revision}.${version.build}`;

  // Increment build number
  version.build += 1;
  const newVersion = `${version.major}.${version.minor}.${version.revision}.${version.build}`;

  console.log(`Version: ${oldVersion} -> ${newVersion}`);

  // Update Info.lua with new version
  const oldVersionLine = /VERSION\s*=\s*\{[^}]+\}/;
  infoContent = infoContent.replace(oldVersionLine, formatVersion(version));
  fs.writeFileSync(INFO_FILE, infoContent);
  console.log(`Updated: ${INFO_FILE}`);

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Remove old zip if exists
  if (fs.existsSync(OUTPUT_ZIP)) {
    fs.unlinkSync(OUTPUT_ZIP);
  }

  // Create zip file using Python (cross-platform)
  const pythonScript = `
import zipfile
import os

output_file = '${OUTPUT_ZIP.replace(/\\/g, '/')}'
source_dir = '${PLUGIN_DIR.replace(/\\/g, '/')}'

with zipfile.ZipFile(output_file, 'w', zipfile.ZIP_DEFLATED) as zipf:
    for root, dirs, files in os.walk(source_dir):
        for file in files:
            file_path = os.path.join(root, file)
            arcname = os.path.relpath(file_path, os.path.dirname(source_dir))
            zipf.write(file_path, arcname)
`;

  try {
    execSync(`python3 -c "${pythonScript}"`, { stdio: 'inherit' });
  } catch {
    // Try with 'python' if 'python3' not found
    execSync(`python -c "${pythonScript}"`, { stdio: 'inherit' });
  }

  // Verify zip was created
  if (fs.existsSync(OUTPUT_ZIP)) {
    const stats = fs.statSync(OUTPUT_ZIP);
    console.log(`\nCreated: ${OUTPUT_ZIP}`);
    console.log(`Size: ${(stats.size / 1024).toFixed(1)} KB`);
  } else {
    throw new Error('Failed to create zip file');
  }

  console.log(`\nBuild complete! Version ${newVersion}`);
}

// Run build
try {
  build();
} catch (error) {
  console.error('Build failed:', error.message);
  process.exit(1);
}
