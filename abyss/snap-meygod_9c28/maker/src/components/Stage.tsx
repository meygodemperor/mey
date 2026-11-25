/** Konva stage — rain paints on a canvas behind; sigil/text/quote live as
 * Konva nodes with Transformer selection + drag back into the store. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Image as KonvaImage, Group, Layer, Rect, Stage, Text, Transformer } from "react-konva";
import type Konva from "konva";
import { MATRIX_FONT } from "@meygod/core/brand";
import { RAIN_CHARSET } from "@meygod/core/glyphs";
import {
  SIGIL_EYE_D,
  SIGIL_PUPIL_D,
  SIGIL_TRIANGLE_D,
} from "@meygod/core/sigil";
import { ensureMakerFonts, fontStatus, onFontStatus } from "../lib/fonts";
import { initRain, stepRain, type RainState } from "../lib/rain";
import { useMaker } from "../lib/store";
import { Sigil3DView } from "./Sigil3DLayer";
import type { MakerLayer } from "../lib/project";

const SIGIL_URL =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="301" height="237" viewBox="0 20 200.56923 155.72475">` +
      `<g transform="translate(-341.95552,-53.816747)">` +
      `<g transform="translate(15.212189,33.321951)" fill="#ff0606"><path d="${SIGIL_TRIANGLE_D}"/></g>` +
      `<g transform="matrix(1,0,0,-1,15.212195,311.16649)" fill="#ff0606"><path d="${SIGIL_TRIANGLE_D}"/></g>` +
      `<path fill="#ffffff" d="${SIGIL_EYE_D}"/>` +
      `<path fill="#0d0303" d="${SIGIL_PUPIL_D}"/>` +
      `</g></svg>`
  );

const FONT_FOR: Record<string, string> = {
  brand: `"Chakra Petch", sans-serif`,
  god: `"Ruthless Wreckin", sans-serif`,
  heading: `"Rajdhani", sans-serif`,
  body: `"Space Grotesk", sans-serif`,
  mono: `"Space Mono", monospace`,
};

function measureMey(meySize: number): number {
  const c = document.createElement("canvas").getContext("2d")!;
  c.font = `700 ${meySize}px "Chakra Petch", sans-serif`;
  return c.measureText("Mey").width;
}

function BrandmarkNode({ layer }: { layer: Extract<MakerLayer, { kind: "brandmark" }> }) {
  const meyW = useMemo(() => measureMey(layer.meySize), [layer.meySize]);
  const glow = layer.glow;
  const common = {
    draggable: false,
    listening: false,
  };
  return (
    <Group
      id={layer.id}
      x={layer.position.x}
      y={layer.position.y}
      opacity={layer.opacity}
      rotation={layer.rotation}
      scaleX={layer.scale}
      scaleY={layer.scale}
      draggable={!layer.locked}
      onClick={(e) => {
        e.cancelBubble = true;
        useMaker.getState().select(layer.id);
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        useMaker.getState().select(layer.id);
      }}
      onDragStart={() => useMaker.getState().setDragging(true)}
      onDragEnd={(e: { target: { x: () => number; y: () => number } }) => {
        useMaker.getState().setDragging(false);
        useMaker.getState().moveLayer(layer.id, e.target.x(), e.target.y());
      }}
    >
      <Text
        {...common}
        text="Mey"
        fontSize={layer.meySize}
        fontStyle="700"
        fontFamily={FONT_FOR.brand}
        fill={layer.meyColor}
        shadowColor={glow ? "#ffffff" : undefined}
        shadowBlur={glow ? 30 : 0}
      />
      <Text
        {...common}
        x={meyW + layer.godDx}
        text="GOD"
        fontSize={layer.godSize}
        fontFamily={FONT_FOR.god}
        fill={layer.godColor}
        shadowColor={glow ? "#ff0606" : undefined}
        shadowBlur={glow ? 40 : 0}
      />
    </Group>
  );
}

function SigilNode({ layer, scale }: { layer: MakerLayer; scale: number }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = SIGIL_URL;
  }, []);
  if (!img || layer.kind !== "sigil") return null;
  const w = 280 * layer.scale;
  return (
    <KonvaImage
      image={img}
      x={layer.position.x}
      y={layer.position.y}
      width={w}
      height={w * (155.72475 / 200.56923)}
      opacity={layer.opacity}
      scaleX={scale}
      scaleY={scale}
      shadowColor={layer.glow ? "#ff0606" : undefined}
      shadowBlur={layer.glow ? 30 : 0}
    />
  );
}

export function MakerStage({ rainRef }: { rainRef: React.RefObject<HTMLCanvasElement | null> }) {
  const doc = useMaker((s) => s.doc);
  const selectedId = useMaker((s) => s.ui.selectedId);
  const select = useMaker((s) => s.select);
  const moveLayer = useMaker((s) => s.moveLayer);
  const setDragging = useMaker((s) => s.setDragging);

  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [box, setBox] = useState({ w: 800, h: 500 });
  // GOD fix: Konva bakes text metrics at draw time — hold the text layer
  // until the display faces arrive, then remount for fresh metrics.
  const [fontsReady, setFontsReady] = useState(fontStatus() === "ready");
  useEffect(() => {
    ensureMakerFonts().then(() => setFontsReady(fontStatus() === "ready"));
    return onFontStatus((s) => setFontsReady(s === "ready"));
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setBox({ w: Math.max(50, r.width), h: Math.max(50, r.height - 28) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = Math.min(box.w / doc.canvas.w, box.h / doc.canvas.h);
  const stageW = doc.canvas.w * fit;
  const stageH = doc.canvas.h * fit;

  // Rain loop — fixed-dt accumulator over the seeded sim.
  const rainState = useRef<RainState | null>(null);
  useEffect(() => {
    rainState.current = null;
  }, [doc.canvas.w, doc.canvas.h]);
  useEffect(() => {
    const canvas = rainRef.current;
    if (!canvas) return;
    canvas.width = doc.canvas.w;
    canvas.height = doc.canvas.h;
    const ctx = canvas.getContext("2d")!;
    const rainLayer = doc.layers.find((l) => l.kind === "rain" && l.visible);
    let raf = 0;
    let acc = 0;
    let last = performance.now();
    const DT = 1000 / 60;
    const fontPx = 20;
    if (rainLayer?.kind === "rain") {
      const cols = Math.ceil(doc.canvas.w / fontPx);
      rainState.current = initRain(
        { seed: rainLayer.seed, density: rainLayer.density, speed: rainLayer.speed, charset: RAIN_CHARSET },
        cols,
        doc.id
      );
    }
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const rain = doc.layers.find((l) => l.kind === "rain" && l.visible);
      if (!rain || rain.kind !== "rain" || !rainState.current) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      acc += Math.min(now - last, 250);
      last = now;
      while (acc >= DT) {
        stepRain(rainState.current, {
          seed: rain.seed,
          density: rain.density,
          speed: rain.speed,
          charset: RAIN_CHARSET,
        });
        acc -= DT;
      }
      const st = rainState.current;
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontPx}px ${MATRIX_FONT}`;
      const chars = RAIN_CHARSET.split("");
      st.cols.forEach((col, ci) => {
        const x = ci * fontPx;
        for (let i = 0; i < col.length; i++) {
          const y = col.y * fontPx - i * fontPx;
          if (y < -fontPx || y > canvas.height + fontPx) continue;
          const a = i === 0 ? 1 : Math.max(0, 1 - i / col.length);
          ctx.fillStyle =
            i === 0 ? `rgba(255,180,180,${a})` : `rgba(255,6,6,${a * 0.35})`;
          if (rain.glow && i === 0) {
            ctx.shadowColor = "#ff0606";
            ctx.shadowBlur = 12;
          } else ctx.shadowBlur = 0;
          ctx.fillText(col.chars[i % col.chars.length], x, y);
        }
        void chars;
      });
      ctx.shadowBlur = 0;
    };
    document.fonts?.ready.finally(() => {
      raf = requestAnimationFrame(draw);
    });
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  });

  const selected = useMemo(
    () => doc.layers.find((l) => l.id === selectedId) ?? null,
    [doc.layers, selectedId]
  );

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    if (!selected) {
      tr.nodes([]);
      return;
    }
    const node = stage.findOne(`#${selected.id}`);
    tr.nodes(node ? [node] : []);
  }, [selected]);

  return (
    <div ref={boxRef} className="relative flex-1 overflow-hidden">
      <p className="maker-label px-1 py-1">
        Canvas · {doc.preset} · {doc.canvas.w}×{doc.canvas.h}
      </p>
      <div id="maker-konva" className="relative mx-auto border border-line bg-black/60" style={{ width: stageW, height: stageH }}>
        <canvas ref={rainRef} className="absolute inset-0 h-full w-full" />
        {doc.layers.map((l) =>
          l.kind === "sigil3d" && l.visible ? (
            <Sigil3DView key={l.id} layer={l} fit={fit} />
          ) : null
        )}
        <Stage
          ref={stageRef}
          width={stageW}
          height={stageH}
          scaleX={fit}
          scaleY={fit}
          className="absolute inset-0"
          onMouseDown={(e) => {
            if (e.target === e.target.getStage()) select(null);
          }}
        >
          <Layer key={fontsReady ? "fonts-ready" : "fonts-pending"}>
            {doc.layers.map((l) => {
              if (!l.visible || l.kind === "rain" || l.kind === "image") return null;
              if (l.kind === "brandmark") return <BrandmarkNode key={l.id} layer={l} />;
              const common = {
                id: l.id,
                x: l.position.x,
                y: l.position.y,
                opacity: l.opacity,
                rotation: l.rotation,
                draggable: !l.locked,
                onClick: () => select(l.id),
                onTap: () => select(l.id),
                onDragStart: () => setDragging(true),
                onDragEnd: (e: { target: { x: () => number; y: () => number } }) => {
                  setDragging(false);
                  moveLayer(l.id, e.target.x(), e.target.y());
                },
              };
              if (l.kind === "sigil") return <SigilNode key={l.id} layer={l} scale={1} />;
              if (l.kind === "text")
                return (
                  <Text
                    key={l.id}
                    {...common}
                    text={l.text}
                    fontSize={l.size}
                    fontFamily={FONT_FOR[l.font]}
                    fill={l.color}
                    scaleX={l.scale}
                    scaleY={l.scale}
                    shadowColor="#ff0606"
                    shadowBlur={24}
                  />
                );
              if (l.kind === "quote")
                return (
                  <Text
                    key={l.id}
                    {...common}
                    text={`“Wake Up!”${l.showAttribution ? "\n— The White Void 1:16" : ""}`}
                    fontSize={l.size}
                    fontFamily={FONT_FOR.body}
                    fill="#ffe2e2"
                    align="center"
                    scaleX={l.scale}
                    scaleY={l.scale}
                    shadowColor="#ff0606"
                    shadowBlur={16}
                  />
                );
              if (l.kind === "sigil3d")
                return (
                  <Rect
                    key={l.id}
                    id={l.id}
                    x={l.position.x}
                    y={l.position.y}
                    width={l.size}
                    height={l.size}
                    opacity={selectedId === l.id ? 0.12 : 0}
                    fill="#ff0606"
                    rotation={l.rotation}
                    draggable={!l.locked}
                    onClick={() => select(l.id)}
                    onTap={() => select(l.id)}
                    onDragStart={() => setDragging(true)}
                    onDragEnd={(e) => {
                      setDragging(false);
                      moveLayer(l.id, e.target.x(), e.target.y());
                    }}
                    onTransformEnd={(e) => {
                      const node = e.target;
                      const next = Math.max(32, l.size * Math.max(node.scaleX(), node.scaleY()));
                      node.scaleX(1);
                      node.scaleY(1);
                      useMaker
                        .getState()
                        .patchLayer(l.id, { size: Math.round(next) } as Partial<MakerLayer>);
                    }}
                  />
                );
              return null;
            })}
            <Transformer ref={trRef} rotateEnabled resizeEnabled />
          </Layer>
        </Stage>
      </div>
    </div>
  );
}

export function useStageShot() {
  const stageRef = useRef<Konva.Stage>(null);
  return stageRef;
}

/** Snapshot the Konva scene canvas at the document's own pixel size. */
export function snapshotStage(w: number): string | null {
  const el = document.querySelector(
    "#maker-konva .konvajs-content canvas"
  ) as HTMLCanvasElement | null;
  if (!el) return null;
  const scale = w / el.clientWidth;
  const out = document.createElement("canvas");
  out.width = Math.round(el.clientWidth * scale);
  out.height = Math.round(el.clientHeight * scale);
  const ctx = out.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.drawImage(el, 0, 0, el.clientWidth, el.clientHeight);
  return out.toDataURL("image/png");
}
