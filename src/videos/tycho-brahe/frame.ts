import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";

export const FrameOverrideContext = createContext<number | null>(null);

export const useSceneFrame = (): number => {
  const override = useContext(FrameOverrideContext);
  const current = useCurrentFrame();
  return override !== null ? override : current;
};
