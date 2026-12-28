import { BagpipeTypes } from "../interfaces";

export interface BagpipeImageSet {
  mainPipe?: string;
  mainPipeOverblown?: string;
  activeHoleImage?: string;
  backActiveHoleImage?: string;
  closedHoleImage?: string;
  backClosedHoleImage?: string;
  blowImage?: string;
  bgImage?: string;
}

export interface BagpipeImages {
  mainPipe?: HTMLImageElement;
  mainPipeOverblown?: HTMLImageElement;
  activeHoleImage?: HTMLImageElement;
  backActiveHoleImage?: HTMLImageElement;
  closedHoleImage?: HTMLImageElement;
  backClosedHoleImage?: HTMLImageElement;
  blowImage?: HTMLImageElement;
  bgImage?: HTMLImageElement;
}

const getNewImageSet = (set: BagpipeImageSet): BagpipeImages => {
  const images = Object.keys(set).reduce((acc: any, key: string) => {
    acc[key] = new Image();
    acc[key].src = (set as any)[key];

    return acc;
  }, {});

  return images;
};

const srcs = {
  [BagpipeTypes.BelarusianTraditionalDuda]: {
    mainPipe: "/images/bel_duda_side_color.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/bel_duda_back.png",
  },
  [BagpipeTypes.Polish]: {
    mainPipe: "/images/duda_polska_2.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/duda_polska_bg.png",
  },
  [BagpipeTypes.BelarusianNONTraditionalDuda]: {
    mainPipe: "/images/bel_duda_side_color_eight_holes.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/bel_duda_back.png",
  },
  [BagpipeTypes.BelarusianOpenDuda]: {
    mainPipe: "/images/bel_duda_side_color_eight_holes.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/bel_duda_back.png",
  },
  [BagpipeTypes.Dudelsack]: {
    mainPipe: "/images/dudelsack_rotated.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/dudelzack_back.png"
  },  
  [BagpipeTypes.Highlander]: {
    mainPipe: "/images/scottish.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_back_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_back_closed.svg",
    blowImage: "/images/blow.svg",
    bgImage: "/images/scottish_back.png"
  },
  // A whistle has no holes on the back, so the "back" images are the front ones
  [BagpipeTypes.TinWhistle]: {
    mainPipe: "/images/flute_side.jpg",
    mainPipeOverblown: "/images/flute_octave.jpg",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_closed.svg",
  },
  // No holes on the back either
  [BagpipeTypes.TripleChanter]: {
    mainPipe: "/images/triple-chanter/chanter.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_closed.svg",
    bgImage: "/images/triple-chanter/bg.png",
  },
  // Six holes on the front, none on the back
  [BagpipeTypes.Silesian]: {
    mainPipe: "/images/silesian/chanter.png",
    activeHoleImage: "/images/piston_open.svg",
    backActiveHoleImage: "/images/piston_open.svg",
    closedHoleImage: "/images/piston_closed.svg",
    backClosedHoleImage: "/images/piston_closed.svg",
    bgImage: "/images/silesian/bg.png",
  },
};

const getBagpipeImages = (bagpipeType: BagpipeTypes) => {
  return getNewImageSet(srcs[bagpipeType]);
};

export const bagpipeImages = {
  [BagpipeTypes.BelarusianTraditionalDuda]: getBagpipeImages(
    BagpipeTypes.BelarusianTraditionalDuda
  ),
  [BagpipeTypes.BelarusianNONTraditionalDuda]: getBagpipeImages(
    BagpipeTypes.BelarusianNONTraditionalDuda
  ),
  [BagpipeTypes.Polish]: getBagpipeImages(BagpipeTypes.Polish),
  [BagpipeTypes.BelarusianOpenDuda]: getBagpipeImages(BagpipeTypes.BelarusianOpenDuda),
  [BagpipeTypes.Dudelsack]: getBagpipeImages(BagpipeTypes.Dudelsack),
  [BagpipeTypes.Highlander]: getBagpipeImages(BagpipeTypes.Highlander),
  [BagpipeTypes.TinWhistle]: getBagpipeImages(BagpipeTypes.TinWhistle),
  [BagpipeTypes.TripleChanter]: getBagpipeImages(BagpipeTypes.TripleChanter),
  [BagpipeTypes.Silesian]: getBagpipeImages(BagpipeTypes.Silesian),
};

const srcToImage = (src: string) => {
  const image = new Image();
  image.src = src;
  return image;
};

// Steel/charcoal finger markers for the tin whistle's metal body, in place of the
// skin-toned imagesTree icons used on the wooden/leather bagpipe images.
export const whistleFingerImages = {
  active: srcToImage("/images/finger_whistle_active.svg"),
  inactive: srcToImage("/images/finger_whistle_inactive.svg"),
};

// Finger markers for the Great Polish bagpipe: the default skin-toned icons with
// slightly stronger shades and a light edge, so they don't blend into its red-brown chanter. Its holes are all single, so only "normal".
export const polishFingerImages = {
  left: {
    active: srcToImage("/images/finger_polish_left_active.svg"),
    inactive: srcToImage("/images/finger_polish_left.svg"),
  },
  right: {
    active: srcToImage("/images/finger_polish_right_active.svg"),
    inactive: srcToImage("/images/finger_polish_right.svg"),
  },
};

// Finger markers for the Koza podhalańska: the skin-toned icons with a thick
// white outline, so they stand out on its dark, speckled chanter photo.
export const kozaFingerImages = {
  left: {
    active: srcToImage("/images/triple-chanter/finger_left_active.svg"),
    inactive: srcToImage("/images/triple-chanter/finger_left.svg"),
  },
  right: {
    active: srcToImage("/images/triple-chanter/finger_right_active.svg"),
    inactive: srcToImage("/images/triple-chanter/finger_right.svg"),
  },
};

export const imagesTree = {
  left: {
    active: {
      double: srcToImage("/images/finger_left_double_active.svg"),
      doubleHalf: srcToImage("/images/finger_left_double_half_active.svg"),
      normal: srcToImage("/images/finger_left_active.svg"),
    },
    inactive: {
      double: srcToImage("/images/finger_left_double.svg"),
      doubleHalf: srcToImage("/images/finger_left_double_half.svg"),
      normal: srcToImage("/images/finger_left.svg"),
    },
  },
  right: {
    active: {
      double: srcToImage("/images/finger_right_double_active.svg"),
      doubleHalf: srcToImage("/images/finger_right_double_half_active.svg"),
      normal: srcToImage("/images/finger_right_active.svg"),
    },
    inactive: {
      double: srcToImage("/images/finger_right_double.svg"),
      doubleHalf: srcToImage("/images/finger_right_double_half.svg"),
      normal: srcToImage("/images/finger_right.svg"),
    },
  },
};
