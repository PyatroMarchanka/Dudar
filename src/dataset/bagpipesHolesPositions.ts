import { BagpipeHolesPositions, BagpipeTypes, Hole } from "../interfaces";

const coefficient = 0.8;

export const coeff = (num: number) => num * coefficient;

const applyCoefficientToHole = (hole: Hole) => ({
  yPos: coeff(hole.yPos),
  leftMargin: coeff(hole.leftMargin),
  diameter: coeff(hole.diameter),
});

const holesToLinesYPositions = (holes: Hole[]) => {
  const res = holes
    .map((hole, i) => {
      if (!hole.isAdditional) {
        const isPreviousAdditional = holes[i + 1]?.isAdditional === true;

        return coeff(
          hole.yPos + hole.diameter / 2 + (isPreviousAdditional ? 11 : 0)
        );
      }

      return 0;
    })
    .filter(Boolean);
  return res;
};

const belarusianTraditionalHolesClosable = [
  { yPos: 524, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 504, leftMargin: 73, diameter: 17 },
  { yPos: 433, leftMargin: 68, diameter: 35 },
  { yPos: 366, leftMargin: 68, diameter: 35 },
  { yPos: 324, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 304, leftMargin: 73, diameter: 17 },
  { yPos: 245, leftMargin: 68, diameter: 35 },
  { yPos: 178, leftMargin: 68, diameter: 35 },
  { yPos: 145, leftMargin: 5, diameter: 17, isAdditional: true },
  { yPos: 125, leftMargin: 5, diameter: 17 },
].reverse();

const polishHolesClosable = [
  { yPos: 560, leftMargin: 73, diameter: 17 },
  { yPos: 480, leftMargin: 68, diameter: 35 },
  { yPos: 395, leftMargin: 68, diameter: 35 },
  { yPos: 319, leftMargin: 73, diameter: 17 },
  { yPos: 250, leftMargin: 68, diameter: 35 },
  { yPos: 185, leftMargin: 68, diameter: 35 },
  { yPos: 140, leftMargin: 30, diameter: 17 },
].reverse();

const belarusianNONTraditionalHolesClosable = [
  { yPos: 475, leftMargin: 68, diameter: 35 },
  { yPos: 420, leftMargin: 68, diameter: 35 },
  { yPos: 387, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 365, leftMargin: 73, diameter: 17 },
  { yPos: 312, leftMargin: 68, diameter: 35 },
  { yPos: 258, leftMargin: 68, diameter: 35 },
  { yPos: 222, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 202, leftMargin: 73, diameter: 17 },
  { yPos: 146, leftMargin: 68, diameter: 35 },
  { yPos: 120, leftMargin: -6, diameter: 35 },
].reverse();

const belarusianOpenHolesClosable = [
  { yPos: 525, leftMargin: 68, diameter: 35 },
  { yPos: 470, leftMargin: 68, diameter: 35 },
  { yPos: 437, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 415, leftMargin: 73, diameter: 17 },
  { yPos: 362, leftMargin: 68, diameter: 35 },
  { yPos: 308, leftMargin: 68, diameter: 35 },
  { yPos: 272, leftMargin: 73, diameter: 17, isAdditional: true },
  { yPos: 252, leftMargin: 73, diameter: 17 },
  { yPos: 196, leftMargin: 68, diameter: 35 },
  { yPos: 170, leftMargin: -6, diameter: 35 },
].reverse();

const dudelsackClosable = [
  { yPos: 620, leftMargin: 50, diameter: 25 },
  { yPos: 568, leftMargin: 50, diameter: 25 },
  { yPos: 492, leftMargin: 53, diameter: 20 },
  { yPos: 436, leftMargin: 50, diameter: 25 },
  { yPos: 328, leftMargin: 50, diameter: 25 },
  { yPos: 262, leftMargin: 53, diameter: 20 },
  { yPos: 186, leftMargin: 50, diameter: 25 },
  { yPos: 140, leftMargin: 20, diameter: 25 },
].reverse();

const highlanderClosable = [
  { yPos: 523, leftMargin: 41, diameter: 25 },
  { yPos: 444, leftMargin: 41, diameter: 25 },
  { yPos: 379, leftMargin: 41, diameter: 22 },
  { yPos: 332, leftMargin: 41, diameter: 22 },
  { yPos: 278, leftMargin: 41, diameter: 20 },
  { yPos: 225, leftMargin: 41, diameter: 20 },
  { yPos: 183, leftMargin: 42, diameter: 17 },
  { yPos: 140, leftMargin: 25, diameter: 25 },
].reverse();

const belarusianTraditionalHoles: BagpipeHolesPositions = {
  closable: belarusianTraditionalHolesClosable.map(applyCoefficientToHole),
  linesYPositions: [...holesToLinesYPositions([...belarusianTraditionalHolesClosable]), coeff(570)],
};

const polishHoles: BagpipeHolesPositions = {
  closable: polishHolesClosable.map(applyCoefficientToHole),
  linesYPositions: [...holesToLinesYPositions([...polishHolesClosable]), coeff(600)],
};

const belarusianNONTraditionalHoles: BagpipeHolesPositions = {
  closable: belarusianNONTraditionalHolesClosable.map(applyCoefficientToHole),
  linesYPositions: [
    ...holesToLinesYPositions([...belarusianNONTraditionalHolesClosable]),
    coeff(570),
  ],
};

const blowImageBelOpenDuda = {
  yPos: coeff(115),
  leftMargin: coeff(32),
  diameter: coeff(30),
};

const belarusianOpenHoles: BagpipeHolesPositions = {
  closable: belarusianOpenHolesClosable.map(applyCoefficientToHole),
  blowImage: blowImageBelOpenDuda,
  linesYPositions: [
    ...holesToLinesYPositions(belarusianOpenHolesClosable),coeff(570),
  ],
};

const blowImageDudelsack = {
  yPos: coeff(90),
  leftMargin: coeff(45),
  diameter: coeff(33),
};

const blowImageHighlander = {
  yPos: coeff(90),
  leftMargin: coeff(36),
  diameter: coeff(27),
};

const dudelsackHoles: BagpipeHolesPositions = {
  closable: dudelsackClosable.map(applyCoefficientToHole),
  blowImage: blowImageDudelsack,
  linesYPositions: [blowImageDudelsack.yPos, ...holesToLinesYPositions(dudelsackClosable)],
};

const highlanderHoles: BagpipeHolesPositions = {
  closable: highlanderClosable.map(applyCoefficientToHole),
  blowImage: blowImageHighlander,
  linesYPositions: [blowImageHighlander.yPos, ...holesToLinesYPositions(highlanderClosable)],
};

// Tin whistle positions are measured on /images/flute_side.jpg (154x1987px) and
// scaled to the canvas with the same numbers as in bagpipesImageProperties.
export const tinWhistleImage = { scale: 0.3, leftMargin: 20, topMargin: -40, width: 154, height: 1987 };

const tinWhistleHoleCentersY = [996, 1116, 1255, 1401, 1513, 1699];
const tinWhistleHoleCenterX = 116;
const tinWhistleHoleDiameter = 16;

const toWhistleCanvasY = (y: number) => y * tinWhistleImage.scale + tinWhistleImage.topMargin;
const toWhistleCanvasX = (x: number) => x * tinWhistleImage.scale + tinWhistleImage.leftMargin;

const tinWhistleClosable: Hole[] = tinWhistleHoleCentersY.map((y) => ({
  yPos: toWhistleCanvasY(y) - tinWhistleHoleDiameter / 2,
  leftMargin: toWhistleCanvasX(tinWhistleHoleCenterX) - tinWhistleHoleDiameter / 2,
  diameter: tinWhistleHoleDiameter,
}));

// First line is for notes with all holes open, then one line per hole (top to bottom)
const tinWhistleHoles: BagpipeHolesPositions = {
  closable: tinWhistleClosable,
  linesYPositions: [
    toWhistleCanvasY(tinWhistleHoleCentersY[0]) - 40,
    ...tinWhistleHoleCentersY.map(toWhistleCanvasY),
  ],
  fingersYPositions: tinWhistleHoleCentersY.map(toWhistleCanvasY),
};

// Triple-chanter positions are measured on /images/triple-chanter/chanter.png
// (342x727px): five holes of the right bore, then the left bore's hole, which
// sits lower and further left.
export const tripleChanterImage = { scale: 1, leftMargin: -187, topMargin: -178, width: 342, height: 727 };

const tripleChanterHoleCenters = [
  { x: 257, y: 290, diameter: 16 },
  { x: 258, y: 356, diameter: 18 },
  { x: 258, y: 439, diameter: 20 },
  { x: 256, y: 507, diameter: 20 },
  { x: 257, y: 580, diameter: 18 },
  { x: 222, y: 647, diameter: 20 },
];

const toTripleChanterCanvasY = (y: number) => y * tripleChanterImage.scale + tripleChanterImage.topMargin;
const toTripleChanterCanvasX = (x: number) => x * tripleChanterImage.scale + tripleChanterImage.leftMargin;

const tripleChanterHoles: BagpipeHolesPositions = {
  closable: tripleChanterHoleCenters.map(({ x, y, diameter }) => ({
    yPos: toTripleChanterCanvasY(y) - diameter / 2,
    leftMargin: toTripleChanterCanvasX(x) - diameter / 2,
    diameter,
  })),
  linesYPositions: tripleChanterHoleCenters.map(({ y }) => toTripleChanterCanvasY(y)),
  fingersYPositions: tripleChanterHoleCenters.map(({ y }) => toTripleChanterCanvasY(y)),
};

// How far left of the right bore the left bore's finger goes
export const tripleChanterFingerXOffsets = tripleChanterHoleCenters.map(
  ({ x }) => (x - tripleChanterHoleCenters[0].x) * tripleChanterImage.scale
);

// Gajdy śląskie positions are measured on /images/silesian/chanter.png (300x800px):
// six holes, one on each segment of the chanter, top to bottom. They are cut on
// the right side of the chanter, so the markers sit right of its middle.
export const silesianImage = { scale: 1, leftMargin: -115, topMargin: -170, width: 300, height: 800 };

const silesianHoleCenters = [
  { x: 174, y: 282 },
  { x: 177, y: 345 },
  { x: 180, y: 405 },
  { x: 182, y: 472 },
  { x: 185, y: 540 },
  { x: 188, y: 617 },
];
const silesianHoleDiameter = 18;
// Where the notes played with every hole covered run, under the bottom hole
const silesianClosedLineY = 680;

const toSilesianCanvasY = (y: number) => y * silesianImage.scale + silesianImage.topMargin;
const toSilesianCanvasX = (x: number) => x * silesianImage.scale + silesianImage.leftMargin;

const silesianHoles: BagpipeHolesPositions = {
  closable: silesianHoleCenters.map(({ x, y }) => ({
    yPos: toSilesianCanvasY(y) - silesianHoleDiameter / 2,
    leftMargin: toSilesianCanvasX(x) - silesianHoleDiameter / 2,
    diameter: silesianHoleDiameter,
  })),
  linesYPositions: [...silesianHoleCenters.map(({ y }) => toSilesianCanvasY(y)), toSilesianCanvasY(silesianClosedLineY)],
  fingersYPositions: silesianHoleCenters.map(({ y }) => toSilesianCanvasY(y)),
};

// The chanter leans a little: how far right of the top hole each finger goes
export const silesianFingerXOffsets = silesianHoleCenters.map(({ x }) => (x - silesianHoleCenters[0].x) * silesianImage.scale);

export const holesPositions = {
  [BagpipeTypes.BelarusianTraditionalDuda]: belarusianTraditionalHoles,
  [BagpipeTypes.BelarusianNONTraditionalDuda]: belarusianNONTraditionalHoles,
  [BagpipeTypes.BelarusianOpenDuda]: belarusianOpenHoles,
  [BagpipeTypes.Polish]: polishHoles,
  [BagpipeTypes.Dudelsack]: dudelsackHoles,
  [BagpipeTypes.Highlander]: highlanderHoles,
  [BagpipeTypes.TinWhistle]: tinWhistleHoles,
  [BagpipeTypes.TripleChanter]: tripleChanterHoles,
  [BagpipeTypes.Silesian]: silesianHoles,
};
