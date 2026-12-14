import { ImageResponse } from "next/og";

export const alt = "Freelance Near Me — Find local talent for your next project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialCard() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", background: "#101010", color: "#fcfbf7", padding: 70 }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 42, letterSpacing: -2 }}>
        <div style={{ background: "#efff00", width: 34, height: 34, marginRight: 18, borderRadius: 17 }} />
        Freelance Near Me
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 98, lineHeight: 1, letterSpacing: -6, fontWeight: 700 }}>
        <div>Find local talent</div>
        <div style={{ color: "#efff00" }}>for your next project.</div>
      </div>
      <div style={{ fontSize: 30 }}>Photography   /   Design   /   Development   /   Events</div>
    </div>, size
  );
}
