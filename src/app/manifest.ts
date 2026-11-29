import type { MetadataRoute } from "next";

/** Lets visitors install HeritageHub on their phone's home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HeritageHub", short_name: "HeritageHub", description: "Timed tickets and crowd forecasts for India's heritage sites.",
    start_url: "/dashboard", scope: "/", display: "standalone", orientation: "portrait", background_color: "#FAF6EE", theme_color: "#1F4D3A",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }],
    shortcuts: [{ name: "My tickets", url: "/dashboard/tickets" }, { name: "Book a visit", url: "/destinations" }, { name: "Live crowd", url: "/crowd-status" }],
  };
}
