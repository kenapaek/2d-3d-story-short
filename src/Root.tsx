import React from "react";
import { Composition } from "remotion";
import { TimothyDexterShort, TIMOTHY_FRAMES } from "./videos/timothy-dexter/TimothyDexter";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TimothyDexter"
      component={TimothyDexterShort}
      durationInFrames={TIMOTHY_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
