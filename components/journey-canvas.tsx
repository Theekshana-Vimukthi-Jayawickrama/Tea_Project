"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import dynamic from "next/dynamic";
import { journey, media } from "@/lib/content";
import { frameBlend, smoothBlend as blend } from "@/lib/camera";

export type CameraState = { position: number; time: number };

const Atmosphere = dynamic(() => import("./atmosphere").then((module) => module.Atmosphere), { ssr: false });

type Surface = HTMLImageElement | HTMLVideoElement;

function fit(ctx: CanvasRenderingContext2D, frame: Surface, width: number, height: number,
  travel = 0, pan = 0, depth = false) {
  const isVideo = frame instanceof HTMLVideoElement;
  const sourceWidth = isVideo ? frame.videoWidth : frame.naturalWidth;
  const sourceHeight = isVideo ? frame.videoHeight : frame.naturalHeight;
  if (sourceWidth === 0 || sourceHeight === 0) return;
  const scale = Math.max(width / sourceWidth, height / sourceHeight) * (1 + travel * .2);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  const left = (sourceWidth - cropWidth) * (.5 + pan * travel);
  const top = (sourceHeight - cropHeight) * (.5 - travel * .11);

  if (!depth || travel === 0) {
    ctx.drawImage(frame, left, top, cropWidth, cropHeight, 0, 0, width, height);
    return;
  }

  // Each band samples a slightly different camera offset. Near foliage moves
  // farther than distant ridgelines, with continuous motion between bands.
  const bands = 32;
  for (let band = 0; band < bands; band++) {
    const heightFraction = band / bands;
    const foreground = heightFraction * heightFraction;
    const spread = foreground * travel * .07;
    const bandWidth = cropWidth * (1 - spread);
    const bandLeft = left + (cropWidth - bandWidth) * .58;
    const bandTop = top + cropHeight * heightFraction;
    const outputTop = Math.round(height * heightFraction);
    const outputBottom = Math.round(height * (band + 1) / bands);
    ctx.drawImage(frame, bandLeft, bandTop, bandWidth, cropHeight / bands, 0, outputTop, width, outputBottom - outputTop);
  }
}

function birds(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, opacity: number) {
  ctx.strokeStyle = "#16251c";
  ctx.lineWidth = Math.max(1, width / 1050);
  ctx.globalAlpha = opacity * .65;
  for (let index = 0; index < 7; index++) {
    const x = ((time * (.015 + index * .001) + .48 + index * .037) % 1.11 - .04) * width;
    const y = (.21 + index * .013 + Math.sin(time * .8 + index) * .022) * height;
    const wing = 3 + (index % 4) * 1.2;
    const flap = Math.sin(time * 8 + index) * wing * .6 - 2;
    ctx.beginPath();
    ctx.moveTo(x - wing, y + flap);
    ctx.quadraticCurveTo(x - wing * .45, y - 3, x, y + 1);
    ctx.quadraticCurveTo(x + wing * .45, y - 3, x + wing, y + flap);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function JourneyCanvas({ camera, paused, reduced, motionFootage }: {
  camera: MutableRefObject<CameraState>;
  paused: boolean;
  reduced: boolean;
  motionFootage: boolean;
}) {
  const surface = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ paused, reduced });
  const [weather, setWeather] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => { settings.current = { paused, reduced }; }, [paused, reduced]);

  useEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2", { powerPreference: "low-power" });
    setWeather(Boolean(gl));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();

    const frames = new Map<string, HTMLImageElement>();
    function image(name: string) {
      const cached = frames.get(name);
      if (cached) return cached.complete && cached.naturalWidth ? cached : undefined;
      const frame = new Image();
      frame.decoding = "async";
      frame.addEventListener("load", () => { needsPaint = true; }, { once: true });
      frame.src = media(name);
      frames.set(name, frame);
      return undefined;
    }
    image("opening");
    image("approach");

    const video = motionFootage ? document.createElement("video") : undefined;
    if (video) {
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.preload = "none";
      video.src = "/api/media/harvest-loop.mp4";
    }

    let animation = 0;
    let lastFrame = 0;
    let drawnPosition = -1;
    let isReady = false;
    let width = 1;
    let height = 1;
    let portrait = false;
    let needsPaint = true;
    const resize = new ResizeObserver(([entry]) => {
      const { width: nextWidth, height: nextHeight } = entry.contentRect;
      const density = Math.min(window.devicePixelRatio || 1, nextWidth > 900 ? 1.25 : 1.45,
        Math.sqrt(2_250_000 / Math.max(1, nextWidth * nextHeight)));
      width = canvas.width = Math.max(1, Math.round(nextWidth * density));
      height = canvas.height = Math.max(1, Math.round(nextHeight * density));
      portrait = width < height;
      needsPaint = true;
    });
    resize.observe(canvas);

    function sceneSource(index: number) {
      if (index >= 9 && portrait) return index === 9 ? "cup-water-portrait" : "cup-portrait";
      return journey[index].image;
    }

    function showScene(index: number, travel: number, alpha: number, time: number) {
      if (!ctx || alpha < .001) return;
      const shot = journey[index];
      const frame = image(sceneSource(index));
      if (!frame) return;
      ctx.globalAlpha = alpha;

      if (index === 6) {
        const field = image("tea");
        if (field) fit(ctx, field, width, height, travel * .4);
        const foreground = image("basket-detail");
        fit(ctx, frame, width, height, travel * .6);
        if (foreground) {
          const size = height * (.56 + .19 * travel);
          ctx.drawImage(foreground, width * .52 - size * .5, height * .38 - travel * height * .06, size, size);
        }
      } else if (index === 5 && video?.readyState && video.readyState >= 2) {
        fit(ctx, video, width, height, travel * .55, shot.pan);
      } else if (index === 5) {
        fit(ctx, frame, width, height, travel * .4, shot.pan);
        const poses = [0, 1, 2, 3, 2, 1];
        const cycle = (time % 5.4) / .9;
        const current = Math.floor(cycle) % poses.length;
        const harvesting = image("harvest-action-" + poses[current]);
        const nextPose = image("harvest-action-" + poses[(current + 1) % poses.length]);
        if (harvesting && time > 0) fit(ctx, harvesting, width, height, travel * .4, shot.pan);
        if (nextPose && time > 0) {
          ctx.globalAlpha = alpha * blend((cycle - current - .55) / .45);
          fit(ctx, nextPose, width, height, travel * .4, shot.pan);
        }
      } else {
        fit(ctx, frame, width, height, index < 9 ? travel : travel * .22, shot.pan, index > 0 && index < 5);
      }

      if (index === 4) {
        const left = image("worker-left");
        const right = image("worker-right");
        const size = height * (.12 + travel * .11);
        const sway = Math.sin(time * 1.4) * size * .025;
        if (left) ctx.drawImage(left, width * .29 + sway, height * .7, size, size);
        if (right) ctx.drawImage(right, width * .7 - sway, height * .59, size, size);
      }

      if (index === 7 || index === 8) {
        const green = image("tea-shoot");
        const dry = image("tea-shoot-brown");
        const drying = index === 8 ? blend(travel * 1.35) : 0;
        const separation = index === 8 ? blend((travel - .61) / .39) : 0;
        if (green || dry) {
          const size = Math.min(width, height) * (index === 7 ? .19 + travel * .18 : .36 - separation * .14);
          ctx.save();
          ctx.translate(width * (.50 + Math.sin(travel * 3.8) * .11) + Math.sin(time * 1.5) * width * .014,
            height * (.36 + travel * (index === 8 ? .43 : .17)) + Math.sin(time * 1.75) * height * .012);
          ctx.rotate((travel - .5) * .74 + Math.sin(time * 1.2) * .16);
          ctx.globalAlpha = alpha * (1 - separation) * (1 - drying);
          if (green) ctx.drawImage(green, -size / 2, -size / 3, size, size * .667);
          ctx.globalAlpha = alpha * drying * (1 - separation);
          if (dry) ctx.drawImage(dry, -size / 2, -size / 3, size, size * .667);
          ctx.fillStyle = "#754119";
          ctx.globalAlpha = alpha * separation;
          for (let particle = 0; particle < 32; particle++) {
            const phase = particle * 2.39996;
            const x = Math.cos(phase + time * .4) * size * (.09 + separation * .43) * (particle % 7) / 7;
            const y = Math.sin(phase) * size * .24 + separation * particle * size * .016;
            ctx.fillRect(x, y, Math.max(1, size * .012), Math.max(1, size * .006));
          }
          ctx.restore();
        }
      }

      if (index === 9 || index === 10) {
        const radius = Math.min(width, height) * (portrait ? .20 : .16);
        const centerX = width * (portrait ? .48 : .51);
        const centerY = height * (portrait ? .57 : .60);
        if (index === 9 && travel > .25) {
          const tea = image(portrait ? "cup-portrait" : "cup-landscape");
          if (tea) {
            const color = blend((travel - .25) / .69);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, radius * (.14 + .97 * color), radius * (.1 + .64 * color), 0, 0, 2 * Math.PI);
            ctx.clip();
            ctx.globalAlpha = alpha * color * .86;
            fit(ctx, tea, width, height, travel * .22);
            ctx.restore();
          }
        }
        ctx.lineWidth = Math.max(1, width / 1500);
        ctx.strokeStyle = index === 10 ? "#e7b772" : "#d6d8bd";
        for (let ring = 0; ring < 3; ring++) {
          const ripple = (time * .38 + ring / 3) % 1;
          ctx.globalAlpha = alpha * .29 * (1 - ripple);
          ctx.beginPath();
          ctx.ellipse(centerX, centerY, radius * (.09 + ripple * .63), radius * (.05 + ripple * .36), 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }

      if (index < 4 && !settings.current.reduced) {
        birds(ctx, width, height, time, alpha);
        if (index < 2) {
          const x = width * (portrait ? .72 : .674);
          const y = height * .405;
          const fall = ctx.createLinearGradient(x, y, x + width * .011, y + height * .13);
          fall.addColorStop(0, "rgba(214,230,222,0)");
          fall.addColorStop(.46, "rgba(225,239,234,.6)");
          fall.addColorStop(1, "rgba(214,230,222,0)");
          ctx.strokeStyle = fall;
          ctx.lineWidth = Math.max(1, width * .0024);
          ctx.globalAlpha = alpha * (.15 + .12 * Math.sin(time * 5));
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + width * .005, y + height * .09, x + width * .011, y + height * .13);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    function paint(timestamp: number) {
      animation = requestAnimationFrame(paint);
      if (!ctx || document.hidden || timestamp - lastFrame < (portrait ? 31 : 15)) return;
      const elapsed = lastFrame ? Math.min(.08, (timestamp - lastFrame) / 1000) : 0;
      lastFrame = timestamp;
      const { paused: stopped, reduced: minimal } = settings.current;
      const position = camera.current.position;
      if (!stopped && !minimal) camera.current.time += elapsed;
      const time = camera.current.time;
      const index = Math.min(journey.length - 1, Math.floor(position));
      const next = Math.min(index + 1, journey.length - 1);
      const fraction = position - index;
      if (video && index === 5 && !stopped && !minimal) {
        if (video.paused && !video.error) void video.play().catch(() => undefined);
      } else if (video && !video.paused) video.pause();
      if (next !== index) image(sceneSource(next));
      if (!image(sceneSource(index))) return;
      if (!needsPaint && position === drawnPosition && (stopped || minimal)) return;
      if (!isReady) {
        isReady = true;
        setReady(true);
      }
      ctx.fillStyle = "#0b261e";
      ctx.fillRect(0, 0, width, height);
      const transition = frameBlend(position, minimal);
      showScene(index, minimal ? 0 : fraction, 1, time);
      if (next !== index) showScene(next, 0, transition, time);
      drawnPosition = position;
      needsPaint = false;
    }

    animation = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(animation);
      resize.disconnect();
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [camera, motionFootage]);

  return (
    <div className="journey-visual" data-paused={paused} aria-hidden="true">
      <canvas ref={surface} className={ready ? "journey-canvas is-ready" : "journey-canvas"} />
      {weather && !reduced && <Atmosphere camera={camera} />}
      {!weather && !reduced && <div className="mist-fallback" />}
    </div>
  );
}
