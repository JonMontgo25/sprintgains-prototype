import type { MetadataRoute } from "next";

/** Lets phones and computers install SprintGains as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SprintGains",
    short_name: "SprintGains",
    description: "Two-week training sprints, logged honestly, improved every retro.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f7f9",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Android crops this one to its own shape; the bars sit inside the safe area.
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
