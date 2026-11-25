import { useEffect, useState } from "react";

/**
 * DebugPane — `?debug=1`. A fixed readout of the viewport and the stage's
 * boxes, so a sizing bug can be measured on the Pi instead of guessed at.
 */
export function DebugPane() {
  const [text, setText] = useState("");

  useEffect(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return "—";
      const r = el.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}×${Math.round(r.height)}`;
    };
    const id = window.setInterval(() => {
      setText(
        [
          `win ${window.innerWidth}×${window.innerHeight} dpr ${window.devicePixelRatio}`,
          `stage  ${box(".mey-stream-stage")}`,
          `canvas ${box(".mey-stream-canvas")}`,
          `main   ${box(".mey-stream-main")}`,
          `stream ${box(".mey-stream-panel--screen")}`,
          `rail   ${box(".mey-stream-rail")}`,
          `chat   ${box(".mey-stream-chat")}`,
          `cam    ${box(".mey-stream-panel--camera")}`,
          `strip  ${box(".mey-stream-strip")}`,
        ].join("\n"),
      );
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  return <pre className="mey-debug-pane">{text}</pre>;
}
