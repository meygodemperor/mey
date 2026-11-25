"use client";

import { useEffect, useState } from "react";
import { MatrixBackground } from "./MatrixBackground";

export function MatrixWrapper({
  children,
  scale = 1,
  glow = false,
}: {
  children: React.ReactNode;
  scale?: number;
  glow?: boolean;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return (
    <MatrixBackground
      speed={0.4}
      fontSize={(isMobile ? 24 : 30) * scale}
      spacing={1}
      zoomMin={1}
      zoomMax={1}
      glow={glow}
    >
      {children}
    </MatrixBackground>
  );
}
