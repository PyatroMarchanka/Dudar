import React from "react";
import { ActiveNote } from "../../interfaces";

import { useDrawStatic } from "../../hooks/useDrawStatic";
import { GenericCanvas } from "./GenericCanvas";

type Props = {
  activeHole: ActiveNote | null;
};

export const StaticCanvas = ({ activeHole }: Props) => {
  const canvasRef = useDrawStatic(activeHole);

  return <GenericCanvas canvasRef={canvasRef} />;
};
