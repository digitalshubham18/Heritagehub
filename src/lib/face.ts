import { z } from "zod";
import { User } from "@/models";
import { decryptSecret, encryptSecret } from "./twofactor";

export const FACE_MAX_DISTANCE = Number(process.env.FACE_MAX_DISTANCE || 0.45); // lower = stricter
export const descriptorSchema = z.array(z.number().finite().min(-2).max(2)).length(128);
/** Admins and operators keep password + two-step code only (they can refund and change money). */
export const faceAllowed = (role: string) => role !== "admin" && role !== "operator";

export const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
export const consistent = (s: number[][]) => s.every((a) => s.every((b) => dist(a, b) < 0.5));

export async function saveFace(userId: any, samples: number[][]) {
  await User.updateOne({ _id: userId }, { $set: { "face.enabled": true, "face.enabledAt": new Date(), "face.templatesEnc": encryptSecret(JSON.stringify(samples)) } });
}
export const removeFace = (userId: any) => User.updateOne({ _id: userId }, { $set: { "face.enabled": false }, $unset: { "face.templatesEnc": "", "face.enabledAt": "" } });
export const hasFace = async (userId: any) => !!((await User.findById(userId).select("face.enabled").lean()) as any)?.face?.enabled;

/** One-to-one check: does this face match the samples stored for THIS account? */
export async function faceMatches(userId: any, d: number[]) {
  const u: any = await User.findById(userId).select("face.enabled +face.templatesEnc");
  if (!u?.face?.enabled || !u.face.templatesEnc) return false;
  const samples: number[][] = JSON.parse(decryptSecret(u.face.templatesEnc));
  return Math.min(...samples.map((s) => dist(s, d))) < FACE_MAX_DISTANCE;
}