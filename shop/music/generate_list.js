#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const MUSIC_DIR = path.resolve(__dirname);
const OUTPUT_FILE = path.join(MUSIC_DIR, "list.json");
const DEFAULT_COVER = "";

const AUDIO_EXTS = new Set([".mp3", ".m4a", ".flac", ".ogg", ".wav", ".mp4"]);

// Read all files in the music directory
const files = fs.readdirSync(MUSIC_DIR);

// Build a map of base name -> { audio, meta, coverExternal }
const entries = new Map();

function getBaseName(filename) {
  // For .meta.json files, strip BOTH .meta and .json
  if (filename.endsWith(".meta.json")) {
    return filename.slice(0, -".meta.json".length);
  }
  const ext = path.extname(filename);
  return path.basename(filename, ext);
}

for (const f of files) {
  const base = getBaseName(f);

  if (!entries.has(base)) {
    entries.set(base, { audio: null, meta: null, coverExternal: null });
  }
  const entry = entries.get(base);

  const ext = path.extname(f).toLowerCase();
  if (AUDIO_EXTS.has(ext)) {
    entry.audio = f;
  } else if (f.endsWith(".meta.json")) {
    entry.meta = f;
  } else if (ext === ".jpg" || ext === ".jpeg" || ext === ".png") {
    entry.coverExternal = f;
  }
}

const tracks = [];

function getAudioDuration(audioFilename) {
  try {
    const audioPath = path.join(MUSIC_DIR, audioFilename);
    const output = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`,
      { timeout: 10000, encoding: "utf-8" }
    ).trim();
    const totalSec = parseFloat(output);
    if (isNaN(totalSec) || totalSec <= 0) return "04:00";
    const m = Math.floor(totalSec / 60);
    const s = Math.floor(totalSec % 60);
    return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
  } catch (e) {
    return "04:00";
  }
}

for (const [base, entry] of entries) {
  if (!entry.audio) continue; // Skip if no audio file

  let title = base;
  let artist = "未知歌手";
  let coverUrl = null;

  // Try to read meta.json
  if (entry.meta) {
    try {
      const metaPath = path.join(MUSIC_DIR, entry.meta);
      const metaData = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      if (metaData.title) title = metaData.title;
      if (metaData.artist) artist = metaData.artist;
      console.log("  meta OK: " + title + " - " + artist);
    } catch (e) {
      console.log("  meta ERR (" + entry.meta + "): " + e.message);
    }
  }

  // Try to use external cover image
  if (entry.coverExternal) {
    coverUrl = "music/" + entry.coverExternal;
  }

  // If no external cover, try to extract from audio via ffmpeg
  if (!coverUrl && entry.audio) {
    const audioPath = path.join(MUSIC_DIR, entry.audio);
    const coverFilename = "cover_" + base + ".jpg";
    const coverPath = path.join(MUSIC_DIR, coverFilename);

    try {
      execSync(
        `ffmpeg -y -i "${audioPath}" -an -c:v mjpeg -f image2 "${coverPath}" 2>/dev/null`,
        { timeout: 10000 }
      );
      if (fs.existsSync(coverPath) && fs.statSync(coverPath).size > 0) {
        coverUrl = "music/" + coverFilename;
      } else {
        try { fs.unlinkSync(coverPath); } catch (e2) {}
      }
    } catch (e) {
      // ffmpeg failed, no embedded cover
    }
  }

  // Fallback to default cover
  if (!coverUrl) {
    coverUrl = DEFAULT_COVER;
  }

  // Get actual duration from audio file
  const duration = getAudioDuration(entry.audio);

  tracks.push({
    title: title,
    artist: artist,
    src: "music/" + entry.audio,
    cover: coverUrl,
    duration: duration,
  });
}

// Generate the JSON output
const output = JSON.stringify(tracks, null, 2);
fs.writeFileSync(OUTPUT_FILE, output, "utf-8");
console.log("\nDone. Generated list.json with " + tracks.length + " tracks.\n");

// Print track listing
tracks.forEach((t, i) => {
  console.log("  " + (i + 1) + ". " + t.title + " - " + t.artist);
});
