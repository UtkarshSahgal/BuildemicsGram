import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/directory";

export const alt = "Buildemics student profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);

  const name = p?.name ?? "Buildemics Student";
  const headline = p?.headline ?? "Research, projects and skills";
  const meta = p ? [p.grade, p.school].filter(Boolean).join(" · ") : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          background: "#F1F5F6", padding: 64, color: "#252829",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>
            Build<span style={{ color: "#5C1FD0" }}>emics</span>
          </div>
          {p?.isFeaturedResearcher && (
            <div style={{ display: "flex", background: "#5C1FD0", color: "white", fontSize: 26, fontWeight: 700, padding: "10px 24px", borderRadius: 999 }}>
              ★ Buildemics Researcher
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
          {meta && <div style={{ display: "flex", fontSize: 32, color: "#252829", opacity: 0.6, marginTop: 14 }}>{meta}</div>}
          <div style={{ display: "flex", fontSize: 36, marginTop: 28, opacity: 0.85 }}>{headline.slice(0, 140)}</div>
        </div>

        <div style={{ display: "flex", height: 12, borderRadius: 6, background: "linear-gradient(90deg, #BA8CEE, #2F1AA3)" }} />
      </div>
    ),
    size,
  );
}
