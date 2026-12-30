import type { MetadataRoute } from "next";

/** The name and icon when someone adds the app to the home screen of a phone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prime Rentals",
    short_name: "Prime Rentals",
    description: "Where Comfort Meets Home",
    start_url: "/",
    display: "browser",
    background_color: "#eef5f6",
    theme_color: "#0b3b46",
    icons: [192, 512].map((size) => ({ src: `/brand/app-icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}
