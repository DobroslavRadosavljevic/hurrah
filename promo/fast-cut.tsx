import { Audio } from "@remotion/media";
import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

import { form } from "../src/behaviors/form";
import { trail } from "../src/behaviors/trail";
import { burst } from "../src/burst";
import { confetti } from "../src/presets/confetti";
import { hearts } from "../src/presets/hearts";
import { streamers } from "../src/presets/streamers";
import { supernova } from "../src/presets/supernova";
import { circle } from "../src/shapes/circle";
import { sample } from "../src/spawners/sample";
import { simulate } from "./particles";

const ice = ["#ffffff", "#aceaff", "#5ba2ff", "#6263ff", "#d2baff"];
const center = { x: 540, y: 540 };
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 4;
const font = '"Helvetica Neue",Arial,sans-serif';

function drawFast(canvas: HTMLCanvasElement, beat: number) {
  const shot = Math.floor(beat / 2);
  if (beat < 4) {
    simulate(canvas, Math.round(beat * 12) + 12, (tick) => {
      if (tick !== 0) {
        return;
      }
      for (let layer = 0; layer < 3; layer++) {
        void supernova({
          canvas,
          seed: 81 + layer,
          from: center,
          count: 340,
          colors: ice,
          scale: 0.6 + layer * 0.55,
          speed: 2.1 + layer * 0.9,
          drag: 0.945,
          gravity: 0,
          emit: 0.06,
          duration: 2600,
          behaviors: [trail({ length: 8, width: 0.55, alpha: 0.6 })],
        });
      }
    });
  } else if (beat < 10) {
    const effect = [confetti, hearts, streamers][shot - 2]!;
    const palette = [
      ["#1450ff", "#429aff", "#72d4ff", "#6152ff"],
      ["#ff1746", "#ff4365", "#ff8195", "#e60039"],
      ["#893aff", "#e250ff", "#ff8dd3", "#5141ff"],
    ][shot - 2]!;
    simulate(canvas, Math.round((beat % 2) * 23) + 12, (tick) => {
      if (tick !== 0) {
        return;
      }
      void effect({
        canvas,
        from: center,
        seed: shot * 111,
        spread: 360,
        count: [340, 145, 100][shot - 2]!,
        speed: 2.7,
        drag: 0.954,
        scale: 3.3,
        emit: 0.08,
        gravity: 0.55,
        colors: palette,
      });
    });
  } else {
    const { left, top } = canvas.getBoundingClientRect();
    const targets = ["0", "hurrah"].map((word, i) => {
      const mask = document.createElement("canvas");
      mask.width = 1080;
      mask.height = 1080;
      const pen = mask.getContext("2d")!;
      pen.font = `700 ${i ? 278 : 550}px ${font}`;
      pen.letterSpacing = i ? "-19px" : "0px";
      pen.textAlign = "center";
      pen.fillText(word, i ? 530 : 540, i ? 583 : 638);
      return sample(mask, { gap: 6, box: { x: left, y: top, width: 1080, height: 1080 } });
    });
    simulate(canvas, Math.round((beat - 10) * 24), (tick) => {
      if (tick !== 0) {
        return;
      }
      void burst({
        canvas,
        seed: 71,
        from: { x: -160, y: -160, width: 1400, height: 1400 },
        count: Math.max(...targets.map((t) => t.points.length / 2)),
        colors: ice,
        shapes: [circle({ size: 5.2, flip: false })],
        emit: 0,
        gravity: 0,
        duration: 8000,
        // oxlint-disable-next-line unicorn/no-thenable -- Keep the word in place as the solid lettering fades in.
        behaviors: [form(targets, { hold: 1.6, then: "stay", strength: 0.11, damping: 0.73 })],
      });
    });
    if (beat >= 15) {
      const pen = canvas.getContext("2d")!;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      const fill = easeOut((beat - 15) / 1.8);
      pen.globalCompositeOperation = "destination-out";
      pen.globalAlpha = fill;
      pen.fillRect(0, 0, 1080, 1080);
      pen.globalCompositeOperation = "source-over";
      pen.fillStyle = "white";
      pen.font = `700 278px ${font}`;
      pen.letterSpacing = "-19px";
      pen.textAlign = "center";
      pen.fillText("hurrah", 530, 583);
    }
  }
}
export function Fast({ tagline }: { tagline: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beat = (frame / fps) * 2.5;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    drawFast(ref.current!, beat);
  }, [beat]);
  const opening = beat < 4;
  const demo = !opening && beat < 10;
  const closing = beat >= 14;
  const reveal = easeOut((beat - (closing ? 15.35 : 10.3)) / 0.95);
  const zoom = opening
    ? 0.72 + 0.28 * easeOut(beat / 1.1) + 0.03 * beat + 3 * clamp((beat - 3.5) * 2) ** 4
    : demo
      ? 1 + 0.12 * (1 - easeOut(beat % 2))
      : 1;
  return (
    <AbsoluteFill
      style={{
        background: demo ? "#fafafa" : "black",
        color: demo ? "#101012" : "white",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: font,
        fontWeight: 700,
      }}
    >
      <Audio src={staticFile("fast.wav")} />
      <canvas
        ref={ref}
        width={1080}
        height={1080}
        style={{
          position: "absolute",
          width: 1080,
          height: 1080,
          maskImage: demo
            ? "radial-gradient(ellipse 500px 175px at center,transparent 58%,black 100%)"
            : undefined,
          scale: opening ? String(0.92 + 0.05 * beat) : undefined,
        }}
      />
      {beat < 10 ? (
        <div
          style={{
            fontSize: opening ? 239 : 152,
            letterSpacing: opening ? -17 : -10,
            scale: String(zoom),
            lineHeight: 1,
            paddingRight: 12,
            textShadow: opening ? "0 0 42px black" : undefined,
          }}
        >
          {opening ? "hurrah" : "49 presets."}
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            top: closing ? 654 : 715,
            fontSize: closing ? 54 : 69,
            fontWeight: 500,
            letterSpacing: -2.7,
            opacity: reveal,
            translate: `0 ${(1 - reveal) * 40}px`,
            color: "#d5d5da",
          }}
        >
          {closing ? tagline : "dependencies"}
        </div>
      )}
    </AbsoluteFill>
  );
}
