"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

const MODELS = "/models/face";
let loading: Promise<any> | null = null;
function loadFace() {
  if (!loading) loading = (async () => {
    const faceapi: any = await import("@vladmandic/face-api");
    await faceapi.tf.ready();
    await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(MODELS), faceapi.nets.faceLandmark68Net.loadFromUri(MODELS), faceapi.nets.faceRecognitionNet.loadFromUri(MODELS)]);
    return faceapi;
  })();
  return loading;
}

/** mode "enrol" returns 3 samples; "verify" returns 1. Needs HTTPS (or localhost) for the camera. */
export function FaceCapture({ mode, onDone, onCancel }: { mode: "enrol" | "verify"; onDone: (d: number[][]) => void; onCancel?: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState("Starting camera…"), [err, setErr] = useState("");
  useEffect(() => {
    let stopped = false, stream: MediaStream | undefined, timer: any;
    const halt = () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
    (async () => {
      try {
        const [faceapi, s] = await Promise.all([loadFace(), navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false })]);
        stream = s; if (stopped) { halt(); return; }
        const v = video.current!; v.srcObject = s; await v.play();
        const want: "left" | "right" = Math.random() < 0.5 ? "left" : "right", need = mode === "enrol" ? 3 : 1;
        const opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        let phase = 0, hits = 0, since = Date.now(), lastShot = 0, busy = false; const shots: number[][] = [];
        setMsg("Look straight at the camera");
        timer = setInterval(async () => {
          if (busy || stopped) return; busy = true;
          try {
            const r = await faceapi.detectSingleFace(v, opts).withFaceLandmarks().withFaceDescriptor();
            if (!r) { hits = 0; return; }
            const p = r.landmarks.positions, ratio = (p[30].x - p[0].x) / (p[16].x - p[0].x), big = r.detection.box.width > v.videoWidth * 0.25;
            const centred = big && ratio > 0.42 && ratio < 0.58;
            const turned = big && (want === "left" ? ratio > 0.64 : ratio < 0.36);
            if (phase === 0) { hits = centred ? hits + 1 : 0; if (hits >= 3) { phase = 1; hits = 0; since = Date.now(); setMsg(`Now slowly turn your head to your ${want}`); } }
            else if (phase === 1) {
              hits = turned ? hits + 1 : 0;
              if (hits >= 2) { phase = 2; hits = 0; setMsg("Turn back and look straight"); }
              else if (Date.now() - since > 10000) { halt(); setErr("That took too long. Cancel and try again."); }
            } else if (centred && Date.now() - lastShot > 700) {
              shots.push(Array.from(r.descriptor as Float32Array)); lastShot = Date.now();
              setMsg(mode === "enrol" ? `Captured ${shots.length} of ${need}` : "Checking…");
              if (shots.length >= need) { halt(); onDone(shots); }
            }
          } finally { busy = false; }
        }, 200);
      } catch (e: any) { halt(); setErr(e?.name === "NotAllowedError" ? "Camera permission was denied. Allow camera access and try again." : "Face check could not start on this device. Use your password instead."); }
    })();
    return halt;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-3">
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl bg-black"><video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover [transform:scaleX(-1)]" /></div>
      {err ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p> : <p role="status" className="text-center text-sm font-medium">{msg}</p>}
      {onCancel && <Button type="button" variant="outline" className="w-full" onClick={onCancel}>Cancel</Button>}
    </div>
  );
}