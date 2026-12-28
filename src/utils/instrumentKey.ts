import { BagpipeTypes } from '../interfaces';

// Transpose values are semitones from A
const transposeB = 2;
const transposeBFlat = 1;
const transposeF = -4;
// E flat below A, not above: the Gajdy śląskie sound low, near D
const transposeLowEFlat = -6;

const pitchClass = (transpose: number) => ((transpose % 12) + 12) % 12;

// Bagpipes that play only in a few keys: the allowed keys, the first one being
// the key to move to from any other.
// The Great Polish bagpipe plays only in B or B flat (A sharp).
// The triple-chanter bagpipe plays only in F.
// The Gajdy śląskie play only in low E flat, in that one octave.
const instrumentKeys: { [key in BagpipeTypes]?: number[] } = {
  [BagpipeTypes.Polish]: [transposeBFlat, transposeB],
  [BagpipeTypes.TripleChanter]: [transposeF],
  [BagpipeTypes.Silesian]: [transposeLowEFlat],
};

// Bagpipes whose keys are also fixed to one octave: E flat a sixth above A
// would put the Gajdy śląskie an octave too high.
const fixedOctave: BagpipeTypes[] = [BagpipeTypes.Silesian];

// Switching to such a bagpipe keeps an allowed key, in any octave (or in its own
// octave on a fixedOctave bagpipe), and moves any other key to its default one.
export const keyForInstrument = (bagpipeType: BagpipeTypes, transpose: number): number => {
  const keys = instrumentKeys[bagpipeType];
  if (!keys) return transpose;
  const key = keys.find((allowed) => pitchClass(allowed) === pitchClass(transpose));
  if (key === undefined) return keys[0];
  return fixedOctave.includes(bagpipeType) ? key : transpose;
};
