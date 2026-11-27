import { Audio, Video } from "@remotion/media";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  getStaticFiles,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Bust } from "../art/People";
import interviewData from "../generated/interviews.json";
import interviewConfig from "../interviews.json";
import { Glow, Layer, Stage, useCam } from "../stage/Stage";
import { COLORS, FONT, SHADOW } from "../theme";
import { INTERVIEW_LEAD } from "../timeline";
import { Beat, Headline, Tag } from "./kinetic";
import { LowerThird } from "./LowerThird";

export type InterviewId = "interview1" | "interview2";

export const INTERVIEWS = {
  interview1: interviewConfig.interview1,
  interview2: interviewConfig.interview2,
} as const;

/** Liegt die Interview-Datei in public/? */
export const interviewExists = (id: InterviewId): boolean =>
  getStaticFiles().some((file) => file.name === INTERVIEWS[id].file);

const isAudio = (file: string) => /\.(mp3|wav|m4a|aac|ogg)$/i.test(file);

/**
 * Interview-Slot. Audio-Dateien bekommen eine Grafik mit Wellenform und
 * mitlaufendem Zitat, Videos werden bildfüllend gezeigt. Fehlt die Datei,
 * erscheint ein Platzhalter mit Countdown.
 */
export const InterviewBlock: React.FC<{ readonly id: InterviewId }> = ({ id }) => {
  const cfg = INTERVIEWS[id];
  const { fps } = useVideoConfig();
  const clipFrames = interviewData[id].frames;

  if (!interviewExists(id)) {
    return <InterviewPlaceholder path={cfg.file} label={cfg.label} />;
  }

  return (
    <AbsoluteFill>
      {isAudio(cfg.file) ? <AudioInterview id={id} /> : <VideoInterview id={id} />}
      <Sequence name={`Ton ${cfg.label}`} from={INTERVIEW_LEAD} durationInFrames={clipFrames} layout="none">
        {isAudio(cfg.file) ? (
          <Audio src={staticFile(cfg.file)} trimBefore={Math.round(cfg.start * fps)} volume={1.15} />
        ) : null}
      </Sequence>
      <Sequence name={`Bauchbinde ${cfg.label}`} from={14} durationInFrames={Math.min(200, clipFrames)}>
        <LowerThird name={cfg.name} role={cfg.role} pDoom={cfg.verdict} valueLabel={cfg.verdictLabel} />
      </Sequence>
    </AbsoluteFill>
  );
};

const VideoInterview: React.FC<{ readonly id: InterviewId }> = ({ id }) => {
  const cfg = INTERVIEWS[id];
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fade = interpolate(frame, [0, 10, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Sequence from={INTERVIEW_LEAD} layout="none">
        <Video
          src={staticFile(cfg.file)}
          trimBefore={Math.round(cfg.start * fps)}
          objectFit="cover"
          style={{ width: "100%", height: "100%" }}
          volume={fade}
        />
      </Sequence>
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(11,15,30,0.7) 0%, rgba(11,15,30,0) 38%)" }} />
    </AbsoluteFill>
  );
};

const BARS = 56;

/** Grafik für ein reines Audio-Interview: Person, Wellenform, Zitat. */
const AudioInterview: React.FC<{ readonly id: InterviewId }> = ({ id }) => {
  const cfg = INTERVIEWS[id];
  const data = interviewData[id];
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame - INTERVIEW_LEAD;
  const level = (k: number) => data.levels[Math.max(0, Math.min(data.levels.length - 1, k))] ?? 0;
  const now = t >= 0 && t < data.frames ? level(t) : 0;

  const cam = useCam([
    { at: 0, x: 0, y: 0, zoom: 1.06 },
    { at: durationInFrames, x: 0, y: 0, zoom: 1 },
  ]);

  const phraseIndex = data.phrases.findIndex((p) => t >= p.from - 4 && t < p.to);
  const active = phraseIndex >= 0 ? data.phrases[phraseIndex] : null;

  return (
    <Stage seed={`audio-${id}`} cam={cam} sky={{ top: "#0C0A22", bottom: "#17123A", glow: COLORS.violet, stars: 70, dust: 12 }}>
      <Layer depth={0.5}>
        <Glow x={480} y={470} r={420 + now * 120} color={COLORS.violet} opacity={0.45 + now * 0.35} />
      </Layer>
      <Layer depth={1}>
        {/* Person mit Sprech-Ringen */}
        <div style={{ position: "absolute", left: 480 - 170, top: 190 }}>
          {[0, 1, 2].map((r) => (
            <div
              key={r}
              style={{
                position: "absolute",
                left: 170 - (190 + r * 46) - now * 40 * (r + 1),
                top: 200 - (190 + r * 46) - now * 40 * (r + 1),
                width: (190 + r * 46 + now * 40 * (r + 1)) * 2,
                height: (190 + r * 46 + now * 40 * (r + 1)) * 2,
                borderRadius: "50%",
                border: `4px solid ${COLORS.violet}`,
                opacity: 0.5 - r * 0.14,
              }}
            />
          ))}
          <div style={{ width: 340, height: 340, borderRadius: 170, backgroundColor: COLORS.panel, overflow: "hidden", position: "relative", top: 30, boxShadow: SHADOW.card }}>
            <div style={{ position: "absolute", left: 30, top: 50 }}>
              <Bust size={280} glasses accent="#E9B48A" color="#2A3566" />
            </div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 110, top: 70 }}>
          <Tag bg={COLORS.yellow} size={32}>
            {cfg.label} · Audio
          </Tag>
        </div>

        {/* Wellenform: Vergangenheit hell, Zukunft gedimmt */}
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: BARS }).map((_, i) => {
            const offset = i - BARS / 2;
            const k = t + offset * 2;
            const v = k >= 0 && k < data.frames ? level(k) : 0;
            const h = 8 + v * 150;
            const x = 880 + i * 17;
            return (
              <rect
                key={i}
                x={x}
                y={250 - h / 2}
                width={9}
                height={h}
                rx={4.5}
                fill={offset <= 0 ? COLORS.yellow : COLORS.inkMuted}
                opacity={offset <= 0 ? 0.95 : 0.35}
              />
            );
          })}
          <line x1={880 + (BARS / 2) * 17 + 4} y1={150} x2={880 + (BARS / 2) * 17 + 4} y2={350} stroke={COLORS.ink} strokeWidth={3} opacity={0.6} />
        </svg>

        {/* Zitat: aktuelle Zeile groß, die vorige gedimmt darüber */}
        <div style={{ position: "absolute", left: 880, top: 400, width: 950 }}>
          {phraseIndex > 0 ? (
            <div style={{ fontFamily: FONT.sans, fontWeight: 700, fontSize: 34, lineHeight: 1.3, color: COLORS.inkMuted, marginBottom: 22 }}>
              {data.phrases[phraseIndex - 1].text}
            </div>
          ) : null}
          {active ? (
            <div
              key={phraseIndex}
              style={{
                fontFamily: FONT.sans,
                fontWeight: 900,
                fontSize: 58,
                lineHeight: 1.2,
                color: COLORS.ink,
                opacity: interpolate(t, [active.from - 4, active.from + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                translate: `0px ${interpolate(t, [active.from - 4, active.from + 6], [24, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                })}px`,
              }}
            >
              „{active.text}“
            </div>
          ) : null}
        </div>
      </Layer>
    </Stage>
  );
};

const InterviewPlaceholder: React.FC<{ readonly path: string; readonly label: string }> = ({ path, label }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const remaining = Math.ceil(Math.max(0, durationInFrames - frame) / fps);
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cam = useCam([
    { at: 0, x: 0, y: 0, zoom: 1 },
    { at: durationInFrames, x: 0, y: 0, zoom: 1.05 },
  ]);
  const size = 360;
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <Stage seed={`placeholder-${label}`} cam={cam} sky={{ top: "#0C0A22", bottom: "#17123A", glow: COLORS.violet, stars: 60, dust: 10 }}>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 90 }}>
        <Beat at={2} enter="pop">
          <div style={{ position: "relative", width: size, height: size }}>
            <svg width={size} height={size} style={{ position: "absolute", inset: 0, rotate: "-90deg" }}>
              <circle cx={size / 2} cy={size / 2} r={radius} fill={COLORS.panel} stroke={COLORS.line} strokeWidth={stroke} />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={COLORS.red}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * progress}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", alignItems: "center", fontFamily: FONT.display, fontSize: 170, color: COLORS.ink }}>
              {remaining}
            </div>
          </div>
        </Beat>
        <div>
          <Tag bg={COLORS.yellow} size={34}>
            {label}
          </Tag>
          <Beat at={10} enter="slam" style={{ marginTop: 16 }}>
            <Headline size={150}>Folgt</Headline>
          </Beat>
          <div style={{ marginTop: 22, fontFamily: FONT.mono, fontSize: 30, fontWeight: 700, color: COLORS.inkSoft }}>public/{path}</div>
        </div>
      </AbsoluteFill>
    </Stage>
  );
};
