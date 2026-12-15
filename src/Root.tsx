import React from "react";
import { AbsoluteFill, Composition, useCurrentFrame } from "remotion";
import { DoubleParkShort, TOTAL_FRAMES, getShotAt20 } from "./videos/double-park/DoubleParkShort";
import { FrameOverrideProvider } from "./videos/double-park/frame";

const Preview100Component: React.FC = () => {
  const idx = useCurrentFrame(); // 0..99
  const sampleFrame = Math.min(
    TOTAL_FRAMES - 1,
    Math.floor((idx * (TOTAL_FRAMES - 1)) / 99)
  );
  const tSec = (sampleFrame / 30).toFixed(1);
  const shot = getShotAt20(sampleFrame);
  const label = `#${String(idx + 1).padStart(3, "0")} ${tSec}s (f${sampleFrame}) S${shot}`;

  return (
    <FrameOverrideProvider frame={sampleFrame}>
      <AbsoluteFill>
        <DoubleParkShort withAudio={false} />
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            padding: "6px 12px",
            borderRadius: 8,
            backgroundColor: "rgba(15, 18, 30, 0.85)",
            color: "#fde68a",
            fontFamily: "'Inter Variable', Inter, monospace",
            fontWeight: 800,
            fontSize: 22,
            border: "2px solid #f59e0b",
          }}
        >
          {label}
        </div>
      </AbsoluteFill>
    </FrameOverrideProvider>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DoubleParkShort"
        component={DoubleParkShort}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={720}
        height={1280}
        defaultProps={{ withAudio: false }}
      />
      <Composition
        id="Preview100"
        component={Preview100Component}
        durationInFrames={100}
        fps={30}
        width={720}
        height={1280}
      />
    </>
  );
};
