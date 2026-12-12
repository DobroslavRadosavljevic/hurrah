import { Audio } from "@remotion/media";
import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { Fast } from "./fast-cut";
import { paint } from "./particles";
import type { Scene } from "./particles";

const scenes: Scene[] = [
  "title",
  "confetti",
  "hearts",
  "streamers",
  "supernova",
  "form",
  "form",
  "end",
];
const orange = "#ff5024";
const ink = "#151314";
const paper = "#fff9eb";

function Flower({ size, angle }: { size: number; angle: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ rotate: `${angle}deg` }}>
      {Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x="41"
          y="0"
          width="18"
          height="52"
          rx="9"
          fill={orange}
          transform={`rotate(${i * 36} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="13" fill={ink} />
    </svg>
  );
}

function Promo({ tagline }: { tagline: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const section = Math.floor(frame / (fps * 2));
  const scene = scenes[section]!;
  const local = frame - Math.min(section, scene === "form" ? 5 : 7) * fps * 2;
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    paint(canvas.current!, scene, local / fps);
  }, [scene, local, fps]);
  const title = scene === "title" || scene === "end";
  const dark = scene === "supernova" || scene === "form";
  const bg = dark
    ? "#110d21"
    : scene === "hearts"
      ? "#ffe1e7"
      : scene === "streamers"
        ? "#e2edff"
        : paper;
  const pop = spring({ frame: local, fps, config: { damping: 13, stiffness: 220 } });
  const angle = local * 1.6 + pop * 36;
  const flex = { display: "flex", alignItems: "center", justifyContent: "center" };
  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        color: dark ? paper : ink,
        fontFamily: "Arial, sans-serif",
        fontWeight: 700,
      }}
    >
      <Audio src={staticFile("beat.wav")} />
      <canvas
        ref={canvas}
        width={1080}
        height={1080}
        style={{ position: "absolute", width: 1080, height: 1080 }}
      />
      {title ? (
        <AbsoluteFill
          style={{
            ...flex,
            flexDirection: "column",
            scale: String(0.84 + 0.16 * pop + local * 0.0007),
            textShadow: `0 0 18px ${bg}`,
          }}
        >
          <div style={{ ...flex, gap: 16, fontSize: 244, letterSpacing: -21, lineHeight: 1 }}>
            <Flower size={174} angle={angle} />
            hurrah
          </div>
          <div
            style={{
              fontSize: 47,
              letterSpacing: -2,
              marginTop: 30,
              background: bg,
              padding: "4px 18px",
              borderRadius: 18,
            }}
          >
            {scene === "title" ? tagline : "49 presets. Zero dependencies."}
          </div>
        </AbsoluteFill>
      ) : (
        <>
          <div
            style={{
              ...flex,
              position: "absolute",
              top: 72,
              left: 80,
              gap: 9,
              fontSize: 54,
              letterSpacing: -4,
            }}
          >
            <Flower size={44} angle={angle} />
            hurrah
          </div>
          <div
            style={{
              position: "absolute",
              right: 80,
              top: 88,
              font: "bold 27px Menlo, monospace",
              letterSpacing: 1,
            }}
          >
            {scene === "form" ? "CUSTOM SHAPES" : "49 PRESETS"}
          </div>
          <div
            style={{
              ...flex,
              position: "absolute",
              bottom: 132,
              width: "100%",
              scale: String(0.87 + 0.13 * pop),
            }}
          >
            <div
              style={{
                ...flex,
                borderRadius: 100,
                background: dark ? paper : ink,
                color: dark ? ink : paper,
                font: "bold 62px Menlo, monospace",
                letterSpacing: -3,
                padding: "28px 62px",
                gap: 3,
              }}
            >
              {scene}
              <span style={{ color: orange }}>()</span>
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
}
const Root = () => (
  <>
    <Composition
      id="Fast"
      component={Fast}
      width={1080}
      height={1080}
      durationInFrames={240}
      fps={30}
      defaultProps={{ tagline: "Particles for the web." }}
    />
    <Composition
      id="Hurrah"
      component={Promo}
      width={1080}
      height={1080}
      durationInFrames={480}
      fps={30}
      defaultProps={{ tagline: "A particle engine for the web" }}
    />
  </>
);
registerRoot(Root);
