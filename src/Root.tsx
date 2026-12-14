import React from "react";
import { Composition } from "remotion";
import { TOTAL_FRAMES, TychoShort } from "./videos/tycho-brahe/TychoShort";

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
    </>
  );
};
