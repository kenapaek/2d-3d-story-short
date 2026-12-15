import React from "react";
import { AbsoluteFill, Composition, useCurrentFrame } from "remotion";
import { FrameOverrideContext } from "./videos/tycho-brahe/frame";
import {
  TOTAL_FRAMES,
  TychoShort,
  getShotDefAt,
} from "./videos/tycho-brahe/TychoShort";

const PREVIEW_COUNT = 100;
const PREVIEW_FRAMES: number[] = Array.from({ length: PREVIEW_COUNT }, (_, i) =>
  Math.round((i / (PREVIEW_COUNT - 1)) * (TOTAL_FRAMES - 1))
);

const Preview100: React.FC = () => {
  const idx = Math.min(PREVIEW_COUNT - 1, Math.max(0, useCurrentFrame()));
  const targetFrame = PREVIEW_FRAMES[idx];
  const sec = (targetFrame / 30).toFixed(1);
  const shot = getShotDefAt(targetFrame);

  return (
    <FrameOverrideContext.Provider value={targetFrame}>
      <AbsoluteFill>
        <TychoShort withAudio={false} />
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 18,
            padding: "8px 14px",
            borderRadius: 10,
            backgroundColor: "rgba(10, 14, 28, 0.84)",
            border: "2px solid rgba(255, 255, 255, 0.75)",
            color: "#ffffff",
            fontFamily: "'Inter Variable', Inter, sans-serif",
            fontWeight: 800,
            fontSize: 22,
            letterSpacing: "0.02em",
            pointerEvents: "none",
          }}
        >
          #{String(idx + 1).padStart(3, "0")} {sec}s (f{targetFrame}) S{shot.id}
        </div>
      </AbsoluteFill>
    </FrameOverrideContext.Provider>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TychoBraheShort"
        component={TychoShort}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={720}
        height={1280}
        defaultProps={{ withAudio: false }}
      />
      <Composition
        id="Preview100"
        component={Preview100}
        durationInFrames={PREVIEW_COUNT}
        fps={30}
        width={720}
        height={1280}
      />
    </>
  );
};
