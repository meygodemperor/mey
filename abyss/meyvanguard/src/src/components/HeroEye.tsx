"use client";

import { useEffect, useRef } from "react";
import { motionAllowed, useTheme } from "@/lib/store";

/**
 * MeyHero mascot — the REAL master geometry from assets/inkscape/logo.svg.
 * viewBox 0 0 1024 1024. Hat = path2 (#0066ff). Eye = eye-white (#ffffff,
 * evenodd) under net translate(-7.3, 89.64554). Pupil = r112.8 circle
 * (#030d07) at net center (511.7, 619.3).
 * Interactivity (blink, pupil follow, float, glow) is layered on top —
 * the shapes themselves are byte-identical to your file.
 */
const HAT_D =
  "M 676.58205,848.99075 C 613.14538,838.5355 555.48062,818.9091 469.67051,778.56765 385.47493,738.9852 379.39796,737.93413 293.39943,748.07993 c -60.21454,7.10394 -169.24765,7.02714 -195.448814,-0.13771 -60.625612,-16.57825 -48.25377,-55.3788 26.464984,-82.99947 24.39117,-9.01646 43.2,-11.36559 98.9969,-12.36424 37.88651,-0.67804 70.63269,-3.101 72.76927,-5.38435 2.13657,-2.28335 12.52663,-24.21357 23.08901,-48.73376 11.69024,-27.13851 22.72031,-45.50166 28.19038,-46.93211 5.75484,-1.50495 14.79133,-17.83978 25.13046,-45.42716 8.87941,-23.69245 37.10382,-85.89594 62.72096,-138.22995 25.61708,-52.33401 49.29963,-100.93906 52.62784,-108.01121 4.46329,-9.48415 27.50717,-23.347 87.8133,-52.82715 45.84403,-22.41048 85.53572,-38.77097 90.35229,-37.24223 12.96065,4.11352 113.03311,109.4947 136.48908,143.72962 11.31546,16.51534 29.32705,35.85717 40.0258,42.98178 10.69869,7.12465 18.56509,15.4905 17.48071,18.59078 -3.23969,9.26323 -43.38407,5.8034 -55.03822,-4.74347 -5.77385,-5.22527 -32.46072,-20.2847 -59.30412,-33.46542 l -48.80622,-23.96491 -17.90058,24.9163 c -16.96956,23.62043 -17.90196,27.12269 -17.92677,67.33742 -0.0348,59.00714 15.50065,189.88006 23.67586,199.42852 3.69615,4.31705 9.34564,29.77684 12.55437,56.57732 7.75116,64.73994 11.69816,71.96693 46.94241,85.9513 73.00746,28.96825 151.70523,39.58629 186.22378,25.12564 26.35349,-11.04006 34.08979,-10.52226 34.08979,2.2817 0,17.33387 -9.1372,29.41488 -32.68404,43.21423 -52.3489,30.67855 -170.8128,45.17153 -255.34581,31.23927 z";

const EYE_D =
  "m 519.1,395.3 -7.5,0.1 h -7.4 l -7.4,0.2 -7,0.2 -6.8,0.2 -6.5,0.2 -5.9,0.4 -5.5,0.3 -4.9,0.4 -4.2,0.5 -3.4,0.4 -2.7,0.6 -7.7,2 -7.2,2 -6.8,2.1 -6.7,2.2 -6.6,2.6 -6.9,2.8 -7.2,3.3 -7.7,3.8 -8.6,4.4 -9.5,5.1 -10.6,5.8 -11.9,6.6 -7.5,4.3 -6.6,3.8 -5.8,3.6 -5.1,3.2 -4.6,3.2 -4.2,3.2 -3.8,3.3 -3.8,3.4 -3.7,3.8 -3.8,4.2 -4.1,4.7 -4.4,5.4 -1.6,1.9 -1.6,1.9 -1.8,2 -1.7,2 -1.8,2 -1.7,1.9 -1.7,1.9 -1.7,1.7 -1.6,1.7 -1.4,1.4 -1.4,1.4 -1.2,1.1 -2.2,2 -1.9,1.9 -1.6,1.6 -1.3,1.5 -1.1,1.3 -0.9,1.3 -0.6,1.2 -0.4,1.1 -0.3,1.2 -0.1,1.3 v 1.3 l 0.1,1.5 0.3,1.8 0.4,1.8 0.5,1.8 0.7,1.8 0.9,1.9 1,1.8 1.1,1.9 1.3,1.9 1.4,1.9 1.6,1.9 1.7,1.9 1.9,1.9 4.2,4.1 4.6,4.5 5,4.7 5.2,5 5.4,5 5.2,4.9 5.1,4.7 4.8,4.4 4.4,3.9 3.8,3.4 3.1,2.7 2.3,1.9 6.7,5.1 7.1,5 7.4,4.9 7.7,4.7 8.1,4.6 8.3,4.5 8.6,4.3 8.9,4.1 9.1,4 9.4,3.8 9.7,3.6 9.8,3.4 5.4,1.7 5.5,1.7 5.7,1.6 5.9,1.5 5.9,1.4 6,1.3 6,1.1 6,1.1 5.9,1 5.7,0.8 5.7,0.7 5.4,0.5 3.1,0.2 3.6,0.1 4,0.1 4.3,0.1 h 4.5 l 4.6,-0.1 4.6,-0.1 4.4,-0.2 4.3,-0.2 3.9,-0.2 3.4,-0.3 3,-0.3 38.2,-8.3 1.5,-0.5 2,-0.7 2.2,-0.9 2.6,-0.9 2.8,-1.1 3.1,-1.3 3.2,-1.3 3.4,-1.3 3.5,-1.5 3.6,-1.4 3.5,-1.5 3.5,-1.5 3.6,-1.5 3.6,-1.5 3.7,-1.6 3.6,-1.5 3.6,-1.5 3.5,-1.5 3.3,-1.4 3.1,-1.3 2.9,-1.2 2.6,-1.1 2.3,-1 1.9,-0.8 7.5,-3.1 6.8,-3.1 6.4,-3 5.8,-3 5.4,-3 5.1,-3 4.7,-3.2 4.6,-3.3 4.4,-3.5 4.4,-3.7 4.4,-4 4.4,-4.3 6.2,-6.3 6,-6.1 5.8,-5.9 5.4,-5.7 5.1,-5.3 4.6,-4.9 4.1,-4.5 3.6,-3.9 2.9,-3.4 2.3,-2.7 1.6,-2 0.7,-1.2 0.6,-1.6 0.3,-1.7 0.1,-1.8 -0.1,-1.9 -0.3,-2 -0.4,-2 -0.7,-2 -0.8,-2 -1,-2.1 -1.2,-1.9 -1.3,-2 -1.5,-1.9 -1,-1 -1.6,-1.7 -2.1,-2.1 -2.7,-2.6 -3.2,-3 -3.7,-3.5 -4.1,-3.9 -4.6,-4.3 -4.9,-4.6 -5.3,-5 -5.7,-5.2 -6,-5.5 -8.8,-7.7 -9.3,-7.5 -9.9,-7.1 -10.4,-6.8 -10.7,-6.4 -11.2,-6.1 -11.5,-5.6 -11.8,-5.3 -12,-4.8 -12.3,-4.3 -12.4,-3.9 -12.5,-3.3 -2.6,-0.5 -3.4,-0.5 -4.2,-0.4 -4.8,-0.4 -5.5,-0.3 -5.9,-0.3 -6.4,-0.2 -6.8,-0.2 -7.1,-0.1 -7.3,-0.1 -7.4,-0.1 z m 112.7,134.4 -0.6,11.1 -1.6,10.9 -2.7,10.7 -3.7,10.5 -4.7,10 -5.7,9.5 -6.6,8.9 -7.4,8.2 -8.2,7.4 -8.9,6.6 -9.5,5.7 -10,4.7 -10.5,3.7 -10.7,2.7 -10.9,1.6 -11.1,0.6 -11,-0.6 -11,-1.6 -10.7,-2.7 -10.4,-3.7 -10.1,-4.7 -9.4,-5.7 -8.9,-6.6 -8.2,-7.4 -7.5,-8.2 -6.6,-8.9 -5.6,-9.5 -4.8,-10 -3.7,-10.5 -2.7,-10.7 -1.6,-10.9 -0.6,-11.1 0.6,-11 1.6,-11 2.7,-10.7 3.7,-10.4 4.8,-10 5.6,-9.5 6.6,-8.9 7.5,-8.2 8.2,-7.5 8.9,-6.6 9.4,-5.6 10.1,-4.8 10.4,-3.7 10.7,-2.7 11,-1.6 11,-0.6 11.1,0.6 10.9,1.6 10.7,2.7 10.5,3.7 10,4.8 9.5,5.6 8.9,6.6 8.2,7.5 7.4,8.2 6.6,8.9 5.7,9.5 4.7,10 3.7,10.4 2.7,10.7 1.6,11 z";

// Net transform of layer-eye(translate(-7.3,119.64554)) + sclera/pupil(translate(0,-30))
const EYE_T = "translate(-7.3,89.64554)";
// The master's evenodd hole (≈r113 at 519,529.7) is an exact-fit socket for the
// pupil — at rest they coincide. A static plug disc (eye-colored, r133) sits
// behind the ring so the roaming pupil reveals sclera, never page background.
// Pupil center in final coords
const PUPIL_CX = 511.7;
const PUPIL_CY = 619.35;

export default function HeroEye({ size = 220, fluid = false }: { size?: number; fluid?: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const { motion, logoVariant, logoGlow } = useTheme();
  const allow = motionAllowed(motion);

  useEffect(() => {
    if (!allow) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const wrap = wrapRef.current;
        const pupil = pupilRef.current;
        if (!wrap || !pupil) return;
        const r = wrap.getBoundingClientRect();
        const pxPerUnit = r.width / 1024;
        const cx = r.left + PUPIL_CX * pxPerUnit;
        const cy = r.top + PUPIL_CY * pxPerUnit;
        const dx = (e.clientX - cx) / pxPerUnit;
        const dy = (e.clientY - cy) / pxPerUnit;
        const dist = Math.hypot(dx, dy) || 1;
        const max = 18; // SVG units — stays inside the white almond
        const s = Math.min(1, max / dist);
        pupil.setAttribute("transform", `translate(${(dx * s).toFixed(1)},${(dy * s).toFixed(1)})`);
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [allow]);

  const hatFill =
    logoVariant === "mono-white" ? "#ffffff" : logoVariant === "mono-black" ? "#0a0a0a" : "#0066ff";
  const eyeFill = logoVariant === "mono-black" ? "#0a0a0a" : "#ffffff";
  const pupilFill = logoVariant === "mono-white" ? "#ffffff" : "#030d07";

  return (
    <div
      ref={wrapRef}
      className={allow ? "mey-float" : undefined}
      style={fluid ? { width: "100%", aspectRatio: "1" } : { width: size, height: size }}
      role="img"
      aria-label="MeyHero wizard hat with watchful eye"
    >
      <svg
        viewBox="0 0 1024 1024"
        width={fluid ? "100%" : size}
        height={fluid ? "100%" : size}
        style={{ filter: allow && logoGlow > 0 ? "var(--mark-glow)" : "none" }}
      >
        <path d={HAT_D} fill={hatFill} />
        <g className={allow ? "mey-blink" : undefined}>
          <g transform={EYE_T}>
            <circle cx={519} cy={529.7} r={133} fill={eyeFill} />
            <path d={EYE_D} fill={eyeFill} fillRule="evenodd" />
          </g>
          <g transform={EYE_T}>
            <g ref={pupilRef} style={{ transition: "transform 0.12s ease-out" }}>
              <circle cx={519} cy={529.7} r={112.8} fill={pupilFill} />
            </g>
          </g>
        </g>
      </svg>
      <style>{`.mey-blink { transform-box: fill-box; transform-origin: center; animation: mey-blink 4.6s infinite; }
        @keyframes mey-blink { 0%, 93%, 100% { transform: scaleY(1); } 95%, 96% { transform: scaleY(0.08); } }
        @media (prefers-reduced-motion: reduce) { .mey-blink { animation: none; } }`}</style>
    </div>
  );
}
