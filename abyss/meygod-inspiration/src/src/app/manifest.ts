import type { MetadataRoute } from "next";

/** Add-to-Home manifest — icon is the MeyGOD sticker (canonical art in
 * meygod/assets/sticker_logo.png, servable copy in public/). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MeyGOD — Inspiration",
    short_name: "MeyGOD",
    description: "Design lab for the MeyGOD look. Frontend only.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f6",
    theme_color: "#ff0606",
    icons: [
      {
        src: "/sticker_logo.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
