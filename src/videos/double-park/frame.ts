import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";

export const FrameOverrideContext = createContext<number | null>(null);

export const FrameOverrideProvider: React.FC<{
  frame: number | null;
  children: React.ReactNode;
}> = ({ frame, children }) =>
  React.createElement(FrameOverrideContext.Provider, { value: frame }, children);

export function useSceneFrame(): number {
  const override = useContext(FrameOverrideContext);
  const current = useCurrentFrame();
  return override !== null ? override : current;
}
