import { ImageResponse } from "next/og";

export const alt = "Buildemics Student Directory";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          background: "#F1F5F6", padding: 80, color: "#252829",
        }}
      >
        <div style={{ display: "flex", fontSize: 96, fontWeight: 800 }}>
          Buildemics <span style={{ color: "#5C1FD0", marginLeft: 24 }}>Students</span>
        </div>
        <div style={{ display: "flex", fontSize: 38, marginTop: 24, opacity: 0.75 }}>
          Research, projects and skills from school students building with PhD mentors.
        </div>
        <div style={{ display: "flex", height: 12, marginTop: 56, borderRadius: 6, background: "linear-gradient(90deg, #BA8CEE, #2F1AA3)" }} />
      </div>
    ),
    size,
  );
}
