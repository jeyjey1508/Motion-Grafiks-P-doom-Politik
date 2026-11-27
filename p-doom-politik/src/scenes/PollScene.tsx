import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Bust } from "../art/People";
import { Robot } from "../components/Icons";
import { Beat, Kicker, Letters, Marker, settle, Sfx, Tag, useSpringAt } from "../components/kinetic";
import { Glow, Layer, Stage, useCam } from "../stage/Stage";
import { COLORS, FONT, SHADOW, SPRINGS } from "../theme";
import { cue, wordAt, type Cues } from "../timeline";

/*
 * Ergebnisse der eigenen Umfrage der Projektgruppe (Prozentwerte wie geliefert).
 * Frage 2: Welches Szenario ist am realistischsten?
 * Frage 5: Was macht mehr Sorgen: KI oder die Menschen, die sie nutzen?
 * Frage 7: Sollte KI stärker reguliert werden?
 */
const SCENARIOS = [
  { label: "Nützliches Werkzeug", pct: 34, color: COLORS.green },
  { label: "Verändert viel, bleibt kontrollierbar", pct: 31, color: COLORS.blue },
  { label: "Große Krisen", pct: 20, color: COLORS.orange },
  { label: "Existenzielle Gefahr", pct: 14, color: COLORS.red },
] as const;

const WORRY = [
  { label: "Eher die Menschen", pct: 50, color: COLORS.yellow, kind: "human" },
  { label: "Beides gleich", pct: 33, color: COLORS.inkSoft, kind: "both" },
  { label: "Eher die KI", pct: 17, color: COLORS.blue, kind: "ai" },
] as const;

const REGULATION = [
  { label: "Viel stärker", pct: 30, color: COLORS.green },
  { label: "Etwas stärker", pct: 34, color: "#1FA97A" },
  { label: "So lassen", pct: 20, color: "#5D6688" },
  { label: "Weniger", pct: 16, color: COLORS.red },
] as const;

const W = 1920;
const BAR_X = 160;
const BAR_W = 1600;
const BAR_Y = 520;
const BAR_H = 150;

/** Gestapelter Balken, dessen Segmente nacheinander aufziehen. */
const StackedBar: React.FC<{
  readonly data: readonly { label: string; pct: number; color: string }[];
  readonly at: number;
  readonly highlight?: number;
  readonly highlightAt?: number;
}> = ({ data, at, highlight, highlightAt = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = data.reduce((s, d) => s + d.pct, 0);
  let x = BAR_X;
  return (
    <>
      {data.map((d, i) => {
        const w = (d.pct / total) * BAR_W;
        const p = settle(frame - (at + i * 6), fps, 12);
        const focus = highlight === i ? settle(frame - highlightAt, fps, 16) : 0;
        const left = x;
        x += w;
        return (
          <React.Fragment key={d.label}>
            <div
              style={{
                position: "absolute",
                left: left + 3,
                top: BAR_Y - focus * 18,
                width: Math.max(0, (w - 6) * p),
                height: BAR_H + focus * 36,
                borderRadius: 18,
                backgroundColor: d.color,
                boxShadow: focus > 0 ? SHADOW.glow(d.color, focus) : SHADOW.card,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONT.display,
                fontSize: 74,
                color: COLORS.bg,
                overflow: "hidden",
              }}
            >
              {p > 0.6 ? `${d.pct} %` : ""}
            </div>
            <div
              style={{
                position: "absolute",
                left: left + 8,
                top: BAR_Y + BAR_H + 30,
                width: w - 16,
                fontFamily: FONT.sans,
                fontWeight: 800,
                fontSize: 30,
                lineHeight: 1.2,
                color: highlight === i && focus > 0.5 ? COLORS.ink : COLORS.inkSoft,
                opacity: Math.min(1, p * 1.3),
              }}
            >
              {d.label}
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

/** Klammer über mehreren Segmenten mit Beschriftung. */
const Bracket: React.FC<{ readonly fromPct: number; readonly toPct: number; readonly at: number; readonly color: string }> = ({
  fromPct,
  toPct,
  at,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = settle(frame - at, fps, 14);
  const x1 = BAR_X + (fromPct / 100) * BAR_W + 6;
  const x2 = BAR_X + (toPct / 100) * BAR_W - 6;
  const y = BAR_Y - 40;
  return (
    <svg width={W} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path
        d={`M ${x1} ${y + 26} V ${y} H ${x2} V ${y + 26}`}
        fill="none"
        stroke={color}
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
    </svg>
  );
};

/**
 * Eigene Umfrage: Szenarien, "KI oder Menschen?" und Wunsch nach Regulierung.
 */
export const PollScene: React.FC<{ readonly cues: Cues }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const u1 = cue(cues, "u1");
  const u2 = cue(cues, "u2");
  const u3 = cue(cues, "u3");
  const u4 = cue(cues, "u4");

  const usAt = wordAt(u1, "wir");
  const pollAt = wordAt(u1, "Umfrage");
  const fourteenAt = wordAt(u2, "14");
  const mostAt = wordAt(u2, "meisten");
  const humansAt = wordAt(u3, "Menschen");
  const halfAt = wordAt(u3, "jeder");
  const twoThirdsAt = wordAt(u4, "zwei");

  const cam = useCam([
    { at: 0, x: 0, y: 0, zoom: 1.06 },
    { at: u2.from, x: 0, y: 0, zoom: 1 },
    { at: u3.from - 14, x: 30, y: 0, zoom: 1.03 },
    { at: u3.from + 14, x: W, y: 0, zoom: 1 },
    { at: u4.from - 14, x: W + 30, y: 0, zoom: 1.03 },
    { at: u4.from + 14, x: W * 2, y: 0, zoom: 1 },
    { at: durationInFrames, x: W * 2, y: 0, zoom: 1.05 },
  ]);

  const worryIn = useSpringAt(u3.from + 4, SPRINGS.smooth);

  return (
    <Stage seed="poll" cam={cam} sky={{ top: "#0B0F28", bottom: "#161D48", glow: COLORS.yellow, glowAt: [50, 45], stars: 60, dust: 14 }}>
      <Layer depth={0.4}>
        <Glow x={900} y={560} r={700} color={COLORS.yellow} opacity={0.18} />
        <Glow x={W * 0.4 + 900} y={560} r={700} color={COLORS.violet} opacity={0.25} />
        <Glow x={W * 0.8 + 900} y={560} r={700} color={COLORS.green} opacity={0.2} />
      </Layer>

      <Layer depth={1}>
        {/* Bild A: Szenarien */}
        <div style={{ position: "absolute", left: BAR_X, top: 90 }}>
          <Letters text="Und wir?" at={usAt - 2} size={230} color={COLORS.yellow} glow={COLORS.yellow} />
          <Beat at={pollAt - 2} enter="left" style={{ marginTop: 16 }}>
            <Tag bg={COLORS.ink} size={34}>
              Eigene Umfrage der Projektgruppe
            </Tag>
          </Beat>
        </div>
        <div style={{ position: "absolute", left: 1000, top: 160, width: 760, textAlign: "right" }}>
          <Beat at={u2.from + 2}>
            <Kicker color={COLORS.inkSoft}>Welches Szenario ist am realistischsten?</Kicker>
          </Beat>
        </div>
        <StackedBar data={SCENARIOS} at={u2.from + 6} highlight={3} highlightAt={fourteenAt} />
        <Bracket fromPct={0} toPct={65.6} at={mostAt} color={COLORS.ink} />
        <div style={{ position: "absolute", left: BAR_X, top: BAR_Y - 130, width: 0.656 * BAR_W, textAlign: "center" }}>
          <Marker at={mostAt + 4} bg={COLORS.ink} size={50}>
            65 % · bleibt kontrollierbar
          </Marker>
        </div>

        {/* Bild B: Menschen oder KI? */}
        <div style={{ position: "absolute", left: W, top: 0, width: W, height: 1080 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 90, textAlign: "center" }}>
            <Beat at={u3.from + 2}>
              <Kicker color={COLORS.yellow}>Was macht mehr Sorgen?</Kicker>
            </Beat>
          </div>
          {WORRY.map((w, i) => {
            const p = settle(frame - (u3.from + 8 + i * 6), fps, 12);
            const big = i === 0 ? settle(frame - humansAt, fps, 14) : 0;
            const colX = 330 + i * 630;
            const barH = w.pct * 7.2;
            return (
              <div key={w.label} style={{ position: "absolute", left: colX - 230, top: 0, width: 460, height: 1080, opacity: Math.min(1, worryIn * 1.4) }}>
                <div style={{ position: "absolute", left: 0, right: 0, top: 940 - barH * p - 330, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 6, height: 280 }}>
                  {w.kind === "ai" ? (
                    <Robot size={190} mood="neutral" />
                  ) : w.kind === "human" ? (
                    <Bust size={250} accent={COLORS.yellow} />
                  ) : (
                    <>
                      <Bust size={170} accent={COLORS.inkSoft} />
                      <Robot size={130} mood="neutral" color="#5D6688" />
                    </>
                  )}
                </div>
                <div
                  style={{
                    position: "absolute",
                    left: 50,
                    right: 50,
                    top: 940 - barH * p,
                    height: barH * p,
                    borderRadius: "20px 20px 0 0",
                    backgroundColor: w.color,
                    boxShadow: big > 0 ? SHADOW.glow(w.color, big) : SHADOW.card,
                    display: "flex",
                    justifyContent: "center",
                    paddingTop: 18,
                    fontFamily: FONT.display,
                    fontSize: 96 + big * 20,
                    whiteSpace: "nowrap",
                    color: COLORS.bg,
                  }}
                >
                  {p > 0.5 ? `${w.pct} %` : ""}
                </div>
                <div style={{ position: "absolute", left: 0, right: 0, top: 958, textAlign: "center", fontFamily: FONT.sans, fontWeight: 900, fontSize: 36, color: i === 0 ? COLORS.ink : COLORS.inkSoft }}>
                  {w.label}
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 1210, top: 250 }}>
            <Marker at={halfAt} size={54}>
              Jeder Zweite
            </Marker>
          </div>
        </div>

        {/* Bild C: Regulierung */}
        <div style={{ position: "absolute", left: W * 2, top: 0, width: W, height: 1080 }}>
          <div style={{ position: "absolute", left: BAR_X, top: 90 }}>
            <Beat at={u4.from + 2}>
              <Kicker color={COLORS.yellow}>Sollte KI stärker reguliert werden?</Kicker>
            </Beat>
            <Letters text="Fast zwei Drittel: Ja" at={twoThirdsAt - 2} size={170} color={COLORS.green} glow={COLORS.green} style={{ marginTop: 10 }} />
          </div>
          <StackedBar data={REGULATION} at={u4.from + 4} />
          <Bracket fromPct={0} toPct={64} at={twoThirdsAt} color={COLORS.green} />
          <div style={{ position: "absolute", left: BAR_X, top: BAR_Y - 130, width: 0.64 * BAR_W, textAlign: "center" }}>
            <Marker at={twoThirdsAt + 6} bg={COLORS.green} size={50}>
              64 % · strengere Regeln
            </Marker>
          </div>
        </div>
        <div style={{ position: "absolute", left: W * 2 + BAR_X, top: 1000, fontFamily: FONT.sans, fontWeight: 700, fontSize: 24, letterSpacing: "0.12em", color: COLORS.inkMuted, whiteSpace: "nowrap" }}>
          EIGENE UMFRAGE DER PROJEKTGRUPPE · RUNDUNGSDIFFERENZEN MÖGLICH
        </div>
      </Layer>

      <Sfx name="whoosh-soft" at={0} />
      <Sfx name="stamp" at={usAt - 2} />
      <Sfx name="click" at={pollAt - 2} />
      {SCENARIOS.map((s, i) => (
        <Sfx key={s.label} name="pop" at={u2.from + 6 + i * 6} volume={0.26} />
      ))}
      <Sfx name="stamp" at={fourteenAt} />
      <Sfx name="whoosh-soft" at={mostAt} />
      <Sfx name="whoosh-long" at={u3.from - 14} />
      {WORRY.map((w, i) => (
        <Sfx key={w.label} name="pop-low" at={u3.from + 8 + i * 6} volume={0.26} />
      ))}
      <Sfx name="impact" at={humansAt} volume={0.26} />
      <Sfx name="click" at={halfAt} />
      <Sfx name="whoosh-long" at={u4.from - 14} />
      {REGULATION.map((r, i) => (
        <Sfx key={r.label} name="pop" at={u4.from + 4 + i * 6} volume={0.26} />
      ))}
      <Sfx name="stamp" at={twoThirdsAt - 2} />
    </Stage>
  );
};
