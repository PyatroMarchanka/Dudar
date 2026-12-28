import { BagpipeTypes } from '../interfaces';

// Transpose values are semitones from A
const transposeB = 2;
const transposeBFlat = 1;
const transposeF = -4;
const transposeEFlat = 6;

const pitchClass = (transpose: number) => ((transpose % 12) + 12) % 12;

// Bagpipes that play only in a few keys: the allowed keys, the first one being
// the key to move to from any other.
// The Great Polish bagpipe plays only in B or B flat (A sharp).
// The triple-chanter bagpipe plays only in F.
// The Dudy żywieckie play in E flat.
const instrumentKeys: { [key in BagpipeTypes]?: number[] } = {
  [BagpipeTypes.Polish]: [transposeBFlat, transposeB],
  [BagpipeTypes.TripleChanter]: [transposeF],
  [BagpipeTypes.Zywiec]: [transposeEFlat],
};

// Switching to such a bagpipe keeps an allowed key, in any octave, and moves
// any other key to its default one.
export const keyForInstrument = (bagpipeType: BagpipeTypes, transpose: number): number => {
  const keys = instrumentKeys[bagpipeType];
  if (!keys) return transpose;
  return keys.some((key) => pitchClass(key) === pitchClass(transpose)) ? transpose : keys[0];
};
