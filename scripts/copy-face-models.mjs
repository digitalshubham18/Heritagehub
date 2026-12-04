import fs from "node:fs";
import path from "node:path";
const src = "node_modules/@vladmandic/face-api/model", dst = "public/models/face";
const keep = ["tiny_face_detector_model", "face_landmark_68_model", "face_recognition_model"];
fs.mkdirSync(dst, { recursive: true });
for (const f of fs.readdirSync(src)) if (keep.some((k) => f.startsWith(k))) { fs.copyFileSync(path.join(src, f), path.join(dst, f)); console.log("copied", f); }