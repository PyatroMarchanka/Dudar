import { BagpipeTypes } from '../interfaces';

// Transpose values are semitones from A
const transposeB = 2;
const transposeBFlat = 1;

const pitchClass = (transpose: number) => ((transpose % 12) + 12) % 12;

// The Great Polish bagpipe plays only in B or B flat (A sharp). Switching to it
// keeps either of those keys, in any octave, and moves any other key to B flat.
export const keyForInstrument = (bagpipeType: BagpipeTypes, transpose: number): number => {
  if (bagpipeType !== BagpipeTypes.Polish) return transpose;
  return [transposeB, transposeBFlat].includes(pitchClass(transpose)) ? transpose : transposeBFlat;
};
