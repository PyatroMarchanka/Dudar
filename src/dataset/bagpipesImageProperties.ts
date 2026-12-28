import { BagpipeTypes } from "../interfaces";
import { coeff, tinWhistleImage, tripleChanterImage, silesianImage } from "./bagpipesHolesPositions";

export interface BagpipesImagesProperties {
  main_pipe: {
    width: number;
    heigth: number;
    imageScale: number;
    leftMargin: number;
    topMargin: number;
  };
  notes: {
    lineHeight: number;
    brickhHeight: number;
    brickHeightHalf: number;
    notesScale: number;
    brickLeftMargin: number;
    notesNamesLeftMargin: number;
    noteNameColor: string;
    // Overrides of the default note brick colors (upcoming / played), for an image they blend into
    brickColor?: string;
    brickPastColor?: string;
  };
  bg?: {
    width: number;
    heigth: number;
    imageScale: number;
    leftMargin: number;
    topMargin: number;
    // Extra fading of the background photo (0..1) on top of the image's own alpha
    opacity?: number;
  };
}

const belarusianDudaImageProperties = {
  main_pipe: {
    width: coeff(400),
    heigth: coeff(900),
    imageScale: coeff(200) / coeff(896),
    leftMargin: coeff(0),
    topMargin: coeff(-27),
  },
  notes: {
    lineHeight: 2,
    brickhHeight: coeff(18),
    brickHeightHalf: coeff(18 / 2),
    notesScale: 0.3,
    brickLeftMargin: coeff(90),
    notesNamesLeftMargin: coeff(40),
    noteNameColor: "#fff",
  },
  bg: {
    width: coeff(552),
    heigth: coeff(1000),
    imageScale: coeff(412) / coeff(800),
    leftMargin: coeff(-40),
    topMargin: coeff(0),
  },
};

export const bagpipesImagesProperties: {
  [key: string]: BagpipesImagesProperties;
} = {
  [BagpipeTypes.BelarusianTraditionalDuda]: belarusianDudaImageProperties,
  [BagpipeTypes.BelarusianNONTraditionalDuda]: belarusianDudaImageProperties,
  [BagpipeTypes.BelarusianOpenDuda]: {
    ...belarusianDudaImageProperties,
    main_pipe: { ...belarusianDudaImageProperties.main_pipe, topMargin: 20 },
  },
  [BagpipeTypes.Dudelsack]: {
    main_pipe: {
      width: coeff(200),
      heigth: coeff(896),
      imageScale: coeff(200) / coeff(896),
      leftMargin: coeff(-38),
      topMargin: coeff(0),
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      brickLeftMargin: coeff(55),
      notesNamesLeftMargin: coeff(5),
      noteNameColor: "#000",
    },
    bg: {
      width: coeff(552),
      heigth: coeff(1000),
      imageScale: coeff(412) / coeff(800),
      leftMargin: coeff(-40),
      topMargin: coeff(0),
    },
  },
  [BagpipeTypes.Highlander]: {
    main_pipe: {
      width: coeff(270),
      heigth: coeff(800),
      imageScale: coeff(200) / coeff(896),
      leftMargin: coeff(-85),
      topMargin: coeff(0),
    },
    bg: {
      width: coeff(400),
      heigth: coeff(800),
      imageScale: coeff(412) / coeff(800),
      leftMargin: coeff(75),
      topMargin: coeff(100),
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      brickLeftMargin: 45,
      notesNamesLeftMargin: coeff(5),
      noteNameColor: "#000",
    },
  },
  [BagpipeTypes.Polish]: {
    main_pipe: {
      width: coeff(600),
      heigth: coeff(1125),
      imageScale: coeff(400) / coeff(750),
      leftMargin: coeff(-35),
      topMargin: coeff(-220),
    },
    bg: {
      width: coeff(800),
      heigth: coeff(819),
      imageScale: coeff(400) / coeff(419),
      leftMargin: coeff(-175),
      topMargin: coeff(0),
      // The photo is busy and brown/gold like the bricks, so fade it further
      opacity: 0.55,
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      brickLeftMargin: 45,
      notesNamesLeftMargin: coeff(5),
      noteNameColor: "#000",
      // A bit darker than the default, to stand out on the faded brown/gold background photo
      brickColor: "#4A3535",
    },
  },
  [BagpipeTypes.TinWhistle]: {
    main_pipe: {
      width: tinWhistleImage.width * tinWhistleImage.scale,
      heigth: tinWhistleImage.height * tinWhistleImage.scale,
      imageScale: tinWhistleImage.scale,
      leftMargin: tinWhistleImage.leftMargin,
      topMargin: tinWhistleImage.topMargin,
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      brickLeftMargin: 70,
      notesNamesLeftMargin: 4,
      noteNameColor: "#000",
    },
  },
  [BagpipeTypes.TripleChanter]: {
    main_pipe: {
      width: tripleChanterImage.width * tripleChanterImage.scale,
      heigth: tripleChanterImage.height * tripleChanterImage.scale,
      imageScale: tripleChanterImage.scale,
      leftMargin: tripleChanterImage.leftMargin,
      topMargin: tripleChanterImage.topMargin,
    },
    bg: {
      width: 345,
      heigth: 965,
      imageScale: 0.5,
      leftMargin: 60,
      topMargin: -60,
      opacity: 0.3,
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      // Notes start playing at the chanter's right edge (x 291 on the photo)
      brickLeftMargin: 291 * tripleChanterImage.scale + tripleChanterImage.leftMargin + 4,
      notesNamesLeftMargin: coeff(5),
      noteNameColor: "#000",
    },
  },
  [BagpipeTypes.Silesian]: {
    main_pipe: {
      width: silesianImage.width * silesianImage.scale,
      heigth: silesianImage.height * silesianImage.scale,
      imageScale: silesianImage.scale,
      leftMargin: silesianImage.leftMargin,
      topMargin: silesianImage.topMargin,
    },
    bg: {
      width: 400,
      heigth: 664,
      imageScale: 0.8,
      leftMargin: 60,
      topMargin: -40,
      opacity: 0.3,
    },
    notes: {
      lineHeight: 2,
      brickhHeight: coeff(18),
      brickHeightHalf: coeff(18 / 2),
      notesScale: 0.3,
      // Notes start playing at the chanter's right edge (x 202 on the photo, at the bottom hole)
      brickLeftMargin: 202 * silesianImage.scale + silesianImage.leftMargin + 4,
      notesNamesLeftMargin: coeff(5),
      noteNameColor: "#000",
    },
  },
};
