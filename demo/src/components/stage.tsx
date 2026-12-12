import {
  ArrowsClockwiseIcon,
  ChatCircleIcon,
  CheckIcon,
  CloudRainIcon,
  DropIcon,
  FireIcon,
  FlowerIcon,
  HeartIcon,
  LeafIcon,
  PaperPlaneTiltIcon,
  SnowflakeIcon,
  SparkleIcon,
} from "@phosphor-icons/react/ssr";
import type { Area } from "hurrah";
import { useState } from "react";
import type { ReactNode, RefObject } from "react";

import type { Target } from "../app.tsx";
import type { Entry } from "../catalog.ts";
import { useFrameStats } from "../lib/frame-stats.ts";

type Props = {
  entry: Entry;
  target: Target;
  onStop: () => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onFire: (from?: Element | Area) => void;
};

/**
 * Where the effect plays: a real piece of product UI for the preset's kind (a payment, a post, a
 * weather card), with the button a user would press. A press on the empty stage fires from the
 * pointer. With "Stage canvas" on, the particles draw into the stage's own canvas and stay in it.
 */
export function Stage({ entry, target, canvasRef, triggerRef, onFire, onStop }: Props) {
  return (
    <main
      className="stage"
      data-target={target}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && event.button === 0) {
          onFire({ x: event.clientX, y: event.clientY });
        }
      }}
    >
      <canvas key={entry.name} ref={canvasRef} className="stage-canvas" aria-hidden />
      <p className="stage-hint">
        {entry.edges ? "This preset chooses where to start." : "Click anywhere on the stage."} Press{" "}
        <kbd>Space</kbd> to fire.
      </p>
      {entry.category === "Celebrate" && (
        <PaymentScene entry={entry} triggerRef={triggerRef} onFire={onFire} />
      )}
      {entry.category === "Reactions" && (
        <PostScene entry={entry} triggerRef={triggerRef} onFire={onFire} />
      )}
      {(entry.category === "Ambient" || entry.category === "Streams") && (
        <WeatherScene entry={entry} triggerRef={triggerRef} onFire={onFire} />
      )}
      <StageStats onStop={onStop} />
    </main>
  );
}

/** The frame numbers of the last or current run, and a Stop that clears every particle. */
function StageStats({ onStop }: { onStop: () => void }) {
  const stats = useFrameStats();
  return (
    <footer className="stage-stats">
      <span className="live" data-running={stats?.running ?? undefined} />
      <span aria-live="polite">{stats?.running ? "Running" : stats ? "Last run" : "Ready"}</span>
      {stats && (
        <>
          <span className="sep wide" />
          <span className="wide">
            {stats.frames} frames in {stats.ms} ms
          </span>
          <span className="sep" />
          <span data-bad={stats.over > 0 || undefined}>{stats.over} over 20 ms</span>
          <span className="sep" />
          worst {stats.worst.toFixed(1)} ms
        </>
      )}
      {stats?.running && (
        <button type="button" className="stop" onClick={onStop}>
          Stop
        </button>
      )}
    </footer>
  );
}

type SceneProps = {
  entry: Entry;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onFire: (from?: Element) => void;
};

function Card({ children, label }: { children: ReactNode; label: string }) {
  return (
    <section className="scene-card" aria-label={label}>
      {children}
    </section>
  );
}

function PaymentScene({ entry, triggerRef, onFire }: SceneProps) {
  return (
    <Card label="Payment sent">
      <div className="scene-status">
        <span className="status-icon">
          <CheckIcon size={18} weight="bold" />
        </span>
        Payment sent
      </div>
      <p className="amount">€1,240.00</p>
      <p className="muted">To Northwind Studio · Invoice #2041 · Today, 14:32</p>
      <dl className="details">
        <div>
          <dt>From</dt>
          <dd>Business account ·· 4471</dd>
        </div>
        <div>
          <dt>Arrives</dt>
          <dd>Instantly</dd>
        </div>
      </dl>
      <div className="scene-actions">
        <button
          ref={triggerRef}
          type="button"
          className="primary-button"
          onClick={(event) => {
            onFire(event.currentTarget);
          }}
        >
          Celebrate with {entry.title}
        </button>
        <button type="button" className="secondary-button">
          View receipt
        </button>
      </div>
    </Card>
  );
}

function PostScene({ entry, triggerRef, onFire }: SceneProps) {
  const [likes, setLikes] = useState(128);
  const [liked, setLiked] = useState(false);
  return (
    <Card label="Post">
      <div className="post-head">
        <span className="post-mark" aria-hidden>
          <SparkleIcon size={18} weight="fill" />
        </span>
        <div>
          <p className="post-author">Lumen Design</p>
          <p className="muted">2 h · Product update</p>
        </div>
      </div>
      <p className="post-body">
        Dark mode is live for everyone. Thanks for the 3,000 votes that got it to the top of the
        roadmap.
      </p>
      <div className="post-actions">
        <button
          ref={triggerRef}
          type="button"
          className="reaction"
          aria-pressed={liked}
          onClick={(event) => {
            setLiked(true);
            setLikes((count) => count + (liked ? 0 : 1));
            onFire(event.currentTarget);
          }}
        >
          <HeartIcon size={18} weight={liked ? "fill" : "regular"} />
          <span className="count">{likes}</span>
          <span className="sr-only">Like, fires {entry.title}</span>
        </button>
        <button type="button" className="reaction">
          <ChatCircleIcon size={18} />
          <span className="count">24</span>
        </button>
        <button type="button" className="reaction">
          <ArrowsClockwiseIcon size={18} />
          <span className="count">9</span>
        </button>
        <button type="button" className="reaction share">
          <PaperPlaneTiltIcon size={18} />
          Share
        </button>
      </div>
    </Card>
  );
}

const WEATHER: Record<string, { icon: ReactNode; city: string; line: string; temp: string }> = {
  snow: {
    icon: <SnowflakeIcon size={22} />,
    city: "Sapporo",
    line: "Light snow until midnight",
    temp: "-2°",
  },
  rain: {
    icon: <CloudRainIcon size={22} />,
    city: "Bergen",
    line: "Steady rain, 8 mm today",
    temp: "9°",
  },
  petals: {
    icon: <FlowerIcon size={22} />,
    city: "Kyoto",
    line: "Cherry blossoms at full bloom",
    temp: "17°",
  },
  leaves: {
    icon: <LeafIcon size={22} />,
    city: "Montréal",
    line: "Windy, leaves at peak color",
    temp: "11°",
  },
  bubbles: {
    icon: <DropIcon size={22} />,
    city: "Lisbon",
    line: "Fresh after the rain",
    temp: "19°",
  },
  embers: {
    icon: <FireIcon size={22} />,
    city: "Reykjavík",
    line: "Clear night, fire pit weather",
    temp: "3°",
  },
};

function WeatherScene({ entry, triggerRef, onFire }: SceneProps) {
  const weather = WEATHER[entry.name] ?? WEATHER.snow!;
  return (
    <Card label="Weather">
      <div className="weather-head">
        <span className="weather-icon">{weather.icon}</span>
        <div>
          <p className="post-author">{weather.city}</p>
          <p className="muted">{weather.line}</p>
        </div>
        <p className="temp">{weather.temp}</p>
      </div>
      <ol className="hours">
        {["Now", "15", "16", "17", "18", "19"].map((hour, index) => (
          <li key={hour}>
            <span className="muted">{hour}</span>
            {weather.icon}
            <span>{Math.trunc(Number(weather.temp)) - (index % 3)}°</span>
          </li>
        ))}
      </ol>
      <div className="scene-actions">
        <button
          ref={triggerRef}
          type="button"
          className="primary-button"
          onClick={(event) => {
            onFire(event.currentTarget);
          }}
        >
          Play {entry.title}
        </button>
      </div>
    </Card>
  );
}
