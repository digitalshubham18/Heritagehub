import { ApiError } from "./api";
import { Guide } from "@/models";

/** The Guide record that belongs to the signed-in guide account. A guide only ever sees and answers requests addressed to this record. */
export async function myGuide(me: any) {
  const g: any = await Guide.findOne({ user: me._id }).populate("destination", "name city slug").lean();
  if (!g) throw new ApiError(404, "Your account is not linked to a guide profile yet. Ask the site operator to link it.");
  return g;
}
