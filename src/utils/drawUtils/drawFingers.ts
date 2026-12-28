import { imagesTree, kozaFingerImages, polishFingerImages, whistleFingerImages } from "../../dataset/bagpipeImages";
import { activeNoteNames, bagpipes, coveredHoles } from "../../dataset/bagpipes";
import { tripleChanterFingerXOffsets, silesianFingerXOffsets } from "../../dataset/bagpipesHolesPositions";
import { BagpipeTypes, SharpNotes, SharpNotesEnum } from "../../interfaces";

type HoleType = "normal" | "double" | "doubleHalf";

const getXpos = (
  bagpipeType: BagpipeTypes,
): {
  backXposNormal: number;
  backXposActive: number;
  xPosNormal: number;
  xPosNormalActive: number;
  fingerSize: number;
  yOffset: number;
  backFingerIdx?: number;
  firstRightHandIdx: number;
  // Per-finger shift along x, for holes that are not in one column
  xOffsets?: number[];
} => {
  switch (bagpipeType) {
    case BagpipeTypes.Polish:
      return {
        backXposNormal: -5,
        backXposActive: -35,
        xPosNormal: 23,
        xPosNormalActive: 35,
        fingerSize: 35,
        yOffset: 20,
        backFingerIdx: 0,
        firstRightHandIdx: 4,
      };
    // Six front holes, no thumb hole: left hand on the top three, right hand below
    case BagpipeTypes.TinWhistle:
      return {
        backXposNormal: 0,
        backXposActive: 0,
        xPosNormal: 45,
        xPosNormalActive: 56,
        fingerSize: 20,
        yOffset: 10,
        backFingerIdx: undefined,
        firstRightHandIdx: 3,
      };
    // Five holes on the right bore and one, lower and further left, on the left
    // bore. No holes on the back.
    case BagpipeTypes.TripleChanter:
      return {
        backXposNormal: 0,
        backXposActive: 0,
        xPosNormal: 50,
        xPosNormalActive: 62,
        fingerSize: 36,
        yOffset: 18,
        backFingerIdx: undefined,
        firstRightHandIdx: 3,
        xOffsets: tripleChanterFingerXOffsets,
      };
    // Six front holes, no thumb hole: left hand on the top three, right hand below.
    // Fingers sit on the right half of the chanter and, lifted, stand out past its edge.
    case BagpipeTypes.Silesian:
      return {
        backXposNormal: 0,
        backXposActive: 0,
        xPosNormal: 44,
        xPosNormalActive: 72,
        fingerSize: 36,
        yOffset: 18,
        backFingerIdx: undefined,
        firstRightHandIdx: 3,
        xOffsets: silesianFingerXOffsets,
      };
    default:
      return {
        backXposNormal: -8,
        backXposActive: -25,
        xPosNormal: 53,
        xPosNormalActive: 65,
        fingerSize: 40,
        yOffset: 20,
        backFingerIdx: 0,
        firstRightHandIdx: 4,
      };
  }
};

const drawFinger = (
  ctx: CanvasRenderingContext2D,
  yPos: number,
  isActive: boolean,
  idx: number,
  holeType: HoleType,
  bagpipeType: BagpipeTypes
) => {
  const {
    backXposNormal,
    backXposActive,
    xPosNormal,
    xPosNormalActive,
    fingerSize,
    yOffset,
    backFingerIdx,
    firstRightHandIdx,
    xOffsets,
  } = getXpos(bagpipeType);
  const isBack = idx === backFingerIdx;

  const backXpos = isActive ? backXposActive : backXposNormal;
  const normalXpos = isActive ? xPosNormalActive : xPosNormal;
  const xPos = (isBack ? backXpos : normalXpos) + (xOffsets?.[idx] ?? 0);
  // The whistle's metal body uses its own steel/charcoal markers instead of the
  // skin-toned finger icons used on the bagpipes, and has no left/right coloring.
  // The Polish chanter gets its own set with a light edge.
  // The Koza podhalańska and the Gajdy śląskie, dark chanters, get a white outline.
  const hand = idx >= firstRightHandIdx ? "right" : "left";
  const state = isActive ? "active" : "inactive";
  const image =
    bagpipeType === BagpipeTypes.TinWhistle
      ? whistleFingerImages[state]
      : bagpipeType === BagpipeTypes.Polish
      ? polishFingerImages[hand][state]
      : bagpipeType === BagpipeTypes.TripleChanter || bagpipeType === BagpipeTypes.Silesian
      ? kozaFingerImages[hand][state]
      : (imagesTree as any)[hand][state][holeType];
  ctx.drawImage(image, xPos, yPos - yOffset, fingerSize, fingerSize);
};

const getHoleType = (
  bagpipeType: BagpipeTypes,
  i: number,
  notes: SharpNotesEnum[]
): HoleType => {
  const isCbekar = notes.includes(SharpNotesEnum.C5);
  const isFbekar = notes.includes(SharpNotesEnum.F5);
  const isGbekar = notes.includes(SharpNotesEnum.G4);

  const map: any = {
    [BagpipeTypes.BelarusianNONTraditionalDuda]: {
      2: isFbekar ? "doubleHalf" : "double",
      5: isCbekar ? "doubleHalf" : "double",
    },
    [BagpipeTypes.BelarusianOpenDuda]: {
      2: isFbekar ? "doubleHalf" : "double",
      5: isCbekar ? "doubleHalf" : "double",
    },
    [BagpipeTypes.BelarusianTraditionalDuda]: {
      0: isFbekar ? "doubleHalf" : "double",
      3: isCbekar ? "doubleHalf" : "double",
      6: isGbekar ? "doubleHalf" : "double",
    },
    [BagpipeTypes.Dudelsack]: {},
    [BagpipeTypes.Highlander]: {},
    [BagpipeTypes.Polish]: {},
    [BagpipeTypes.TinWhistle]: {},
    [BagpipeTypes.TripleChanter]: {},
    [BagpipeTypes.Silesian]: {},
  };

  return map[bagpipeType][i] || "normal";
};

export const drawFingers = (
  ctx: CanvasRenderingContext2D,
  bagpipeType: BagpipeTypes,
  activeNote: { note: SharpNotes; octave: number; chord?: string[] },
  notesNames: SharpNotesEnum[]
) => {
  if (!activeNote) {
    return;
  }
  const { holesPositions, fingersMaps } = bagpipes[bagpipeType];
  const inactiveFingers = coveredHoles(fingersMaps, activeNoteNames(bagpipeType, activeNote));

  const yPoses =
    holesPositions.fingersYPositions ||
    holesPositions.linesYPositions.slice(0, holesPositions.linesYPositions.length - 1);
  const holeTypes = yPoses.map((_, i) => {
    return getHoleType(bagpipeType, i, notesNames);
  });

  yPoses.forEach((yPos, i) => {
    if (inactiveFingers) {
      drawFinger(ctx, yPos, !inactiveFingers.includes(i), i, holeTypes[i], bagpipeType);
    }
  });
};
