import { useEffect, useState, useRef, type CSSProperties } from "react";

interface HoloFoilProps {
  style?: CSSProperties;
  className?: string;
}

const STYLE_BASE: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  borderRadius: "inherit",
};

export function HoloFoil({ style, className }: HoloFoilProps) {
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setMousePos({
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      });
    };
    const onLeave = () => setMousePos({ x: 0.5, y: 0.5 });
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const beamAngle = 105 + mousePos.x * 30 + mousePos.y * 15;

  return (
    <div ref={containerRef} className={className} style={{ ...STYLE_BASE, ...style }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.06)",
          zIndex: 0,
        }}
      />
      <div
        className="holo-beam"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${beamAngle}deg,
            transparent 20%, rgba(255,255,255,0.15) 38%,
            rgba(255,255,255,0.4) 48%, rgba(255,255,255,0.15) 58%,
            transparent 70%)`,
          mixBlendMode: "color-dodge",
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(125deg, rgba(255,0,132,0.2) 15%, rgba(252,164,0,0.18) 30%, rgba(255,255,0,0.10) 40%, rgba(0,255,138,0.18) 60%, rgba(0,207,255,0.2) 85%)",
          mixBlendMode: "overlay",
          zIndex: 1,
        }}
      />
    </div>
  );
}

export function RainbowHolo({ style, className }: HoloFoilProps) {
  return (
    <div className={className} style={{ ...STYLE_BASE, ...style }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.06)", zIndex: 0 }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(135deg, #ff008480 0%, #fca40060 20%, #ffff0050 40%, #00ff8a50 60%, #00cfff60 80%, #cc4cfa80 100%)",
          mixBlendMode: "color-dodge",
          opacity: 0.75,
          zIndex: 1,
        }}
      />
    </div>
  );
}

export function CosmosHolo({ style, className }: HoloFoilProps) {
  return (
    <div className={className} style={{ ...STYLE_BASE, ...style }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.06)", zIndex: 0 }} />
      <div
        className="holo-sparkle"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2) 0%, transparent 10%), radial-gradient(circle at 70% 20%, rgba(255,255,255,0.15) 0%, transparent 8%), radial-gradient(circle at 40% 60%, rgba(255,255,255,0.18) 0%, transparent 12%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.12) 0%, transparent 9%), radial-gradient(circle at 20% 80%, rgba(255,255,255,0.15) 0%, transparent 7%)",
          mixBlendMode: "color-dodge",
          zIndex: 1,
        }}
      />
    </div>
  );
}

export function GoldHolo({ style, className }: HoloFoilProps) {
  return (
    <div className={className} style={{ ...STYLE_BASE, ...style }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.06)", zIndex: 0 }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(135deg, rgba(255,215,0,0.35) 0%, rgba(255,180,0,0.2) 30%, rgba(255,230,50,0.3) 50%, rgba(255,180,0,0.2) 70%, rgba(255,215,0,0.35) 100%)",
          mixBlendMode: "overlay",
          zIndex: 1,
        }}
      />
    </div>
  );
}

export function getHoloComponent(style: string) {
  switch (style) {
    case "Standard Holo": return HoloFoil;
    case "Rainbow": return RainbowHolo;
    case "Cosmos": return CosmosHolo;
    case "Gold": return GoldHolo;
    default: return null;
  }
}
