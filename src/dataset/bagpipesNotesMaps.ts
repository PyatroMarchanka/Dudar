import { BagpipeNotesMap, BagpipeNotesVelocity, BagpipeTypes, SharpNotesEnum } from "../interfaces";

const belarusianTraditionalDudaNotes: BagpipeNotesMap = {
  [SharpNotesEnum["E4"]]: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum["G4"]]: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  [SharpNotesEnum["G#4"]]: [0, 1, 2, 3, 4, 5, 6, 7],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5, 6, 8, 9],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 4, 5, 7, 8, 9],
  [SharpNotesEnum.C5]: [0, 1, 2, 3, 4, 6, 7, 8, 9],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 3, 6, 7, 8, 9],
  [SharpNotesEnum.D5]: [0, 1, 2, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum.E5]: [0, 1, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum.F5]: [0, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum["F#5"]]: [2, 3, 4, 5, 6, 7, 8, 9],
};

const polishDudaNotes: BagpipeNotesMap = {
  [SharpNotesEnum["E4"]]: [0, 1, 2, 3, 4, 5, 6],
  [SharpNotesEnum["G#4"]]: [0, 1, 2, 3, 4, 5],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 6],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 5, 6],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 4, 5, 6],
  [SharpNotesEnum.D5]: [0, 1, 2, 3, 4, 5, 6],
  [SharpNotesEnum.E5]: [0, 1, 3, 4, 5, 6],
  [SharpNotesEnum["F#5"]]: [1, 2, 3, 4, 5, 6],
};

const belarusianNONTraditionalDudaNotes: BagpipeNotesMap = {
  [SharpNotesEnum.G4]: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum["G#4"]]: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 4, 5, 6, 7],
  [SharpNotesEnum.C5]: [0, 1, 2, 3, 4, 5, 6, 8],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 3, 4, 5, 8],
  [SharpNotesEnum.D5]: [0, 1, 2, 3, 4, 6, 7, 8],
  [SharpNotesEnum.E5]: [0, 1, 2, 3, 5, 6, 7, 8],
  [SharpNotesEnum.F5]: [0, 1, 2, 4, 5, 6, 7, 8],
  [SharpNotesEnum["F#5"]]: [0, 1, 4, 5, 6, 7, 8],
  [SharpNotesEnum.G5]: [0, 2, 3, 4, 5, 6, 7, 8],
  [SharpNotesEnum.A5]: [1, 2, 3, 4, 5, 6, 7, 8],
};

const belarusianOpenDudaNotes: BagpipeNotesMap = {
  [SharpNotesEnum.G4]: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum["G#4"]]: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 4, 5, 6, 7],
  [SharpNotesEnum.C5]: [0, 1, 2, 3, 4, 5, 6],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 3, 4, 5],
  [SharpNotesEnum.D5]: [0, 1, 2, 3, 4],
  [SharpNotesEnum.E5]: [0, 1, 2, 3],
  [SharpNotesEnum.F5]: [0, 1, 2],
  [SharpNotesEnum["F#5"]]: [0, 1],
  [SharpNotesEnum.G5]: [0],
  [SharpNotesEnum.A5]: [],
};

const dudelsackNotes: BagpipeNotesMap = {
  [SharpNotesEnum.G4]: [0, 1, 2, 3, 4, 5, 6, 7],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5, 6],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 4, 5],
  [SharpNotesEnum.C5]: [0, 1, 2, 3, 4],
  [SharpNotesEnum.D5]: [0, 1, 2, 3],
  [SharpNotesEnum.E5]: [0, 1, 2],
  [SharpNotesEnum.F5]: [0, 1],
  [SharpNotesEnum.G5]: [0],
  [SharpNotesEnum.A5]: [],
};

const highlanderNotes: BagpipeNotesMap = {
  [SharpNotesEnum.G4]: [0, 1, 2, 3, 4, 5, 6, 7],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5, 6],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 4, 5],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 3, 4],
  [SharpNotesEnum.D5]: [0, 1, 2, 3],
  [SharpNotesEnum.E5]: [0, 1, 2],
  [SharpNotesEnum["F#5"]]: [0, 1],
  [SharpNotesEnum.G5]: [0],
  [SharpNotesEnum.A5]: [],
};

// The catalog tunes are in A, so the whistle is treated as an A whistle: A4 is played
// with all holes covered. Transpose only shifts the sound and the note names, so
// transposing to D keeps this fingering and sounds like a D whistle.
// Written an octave below sounding pitch. Holes are numbered from the mouthpiece
// down; listed holes are covered. The second octave uses the same fingering and is
// overblown (the upper tonic is usually played with the top hole open).
// Chromatic notes use cross fingerings. Notes that are really half-holed (A#: the
// lowest hole half covered) are shown with that hole open.
const tinWhistleOctave = (octave: 4 | 5) => {
  const next = octave + 1;
  return {
    [`A#${octave}`]: [0, 1, 2, 3, 4],
    [`B${octave}`]: [0, 1, 2, 3, 4],
    [`C${next}`]: [0, 1, 2, 4, 5],
    [`C#${next}`]: [0, 1, 2, 3],
    [`D${next}`]: [0, 1, 2],
    [`D#${next}`]: [0, 1, 4],
    [`E${next}`]: [0, 1],
    [`F${next}`]: [0, 2, 3, 4],
    [`F#${next}`]: [0],
  };
};

const tinWhistleNotes: BagpipeNotesMap = {
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4, 5],
  ...tinWhistleOctave(4),
  [SharpNotesEnum.G5]: [1, 2],
  [SharpNotesEnum["G#5"]]: [],
  // Second octave
  [SharpNotesEnum.A5]: [1, 2, 3, 4, 5],
  ...tinWhistleOctave(5),
  [SharpNotesEnum.G6]: [1],
  [SharpNotesEnum["G#6"]]: [],
  // Top of the third octave, blown hard
  [SharpNotesEnum.A6]: [1, 2, 3, 4, 5],
};

// Koza podhalańska (Podhale bagpipe), a triple-chanter bagpipe: one chanter stock with three bores. The middle bore
// sounds c1 all the time, as a drone. The left bore has one hole, at the bottom:
// opened, it sounds f1. The right bore has five holes and plays the melody, one
// open hole for each note. With every hole covered only the drones sound.
// Holes 0-4 are the right bore, top to bottom; hole 5 is the left bore's hole.
// The instrument is in F (f1 g1 a1 h1 c2 d2), written here in A like the other
// bagpipes: the key is set to F (transpose -4), see instrumentKey.ts.
const tripleChanterNotes: BagpipeNotesMap = {
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4], // f1, left bore
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 5], // g1
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 4, 5], // a1
  // The h1 hole sounds about 480 Hz, between b1 (466 Hz) and h1 (494 Hz), so
  // transcriptions from real playing give either: both use the same hole
  [SharpNotesEnum.D5]: [0, 1, 3, 4, 5], // b1
  [SharpNotesEnum["D#5"]]: [0, 1, 3, 4, 5], // h1
  [SharpNotesEnum.E5]: [0, 2, 3, 4, 5], // c2
  [SharpNotesEnum["F#5"]]: [1, 2, 3, 4, 5], // d2
};

// Gajdy śląskie (Silesian bagpipe): six holes on the front, closed fingering, one
// hole opened at a time from the bottom up. Holes are numbered top to bottom.
// The chanter plays c1 d1 e1 fis1 g1 a1 h1 c2 over a d drone, so its tonic is d
// and c1 is a subtonic under it. Written here in A like the other bagpipes
// (G4 A4 B4 C#5 D5 E5 F#5 G5): the key is set to low E flat (transpose -6), see instrumentKey.ts.
// The finger chart gives the top note (c2, written G5) the same fingering as d1:
// only the bottom hole open.
const silesianNotes: BagpipeNotesMap = {
  [SharpNotesEnum.G4]: [0, 1, 2, 3, 4, 5],
  [SharpNotesEnum.A4]: [0, 1, 2, 3, 4],
  [SharpNotesEnum.B4]: [0, 1, 2, 3, 5],
  [SharpNotesEnum["C#5"]]: [0, 1, 2, 4, 5],
  [SharpNotesEnum.D5]: [0, 1, 3, 4, 5],
  [SharpNotesEnum.E5]: [0, 2, 3, 4, 5],
  [SharpNotesEnum["F#5"]]: [1, 2, 3, 4, 5],
  [SharpNotesEnum.G5]: [0, 1, 2, 3, 4],
};

// Everything from the upper tonic (A5) up is overblown
const tinWhistleOverblownNotes = Object.keys(tinWhistleNotes).filter(
  (note) => note.endsWith("6") || ["A5", "A#5", "B5"].includes(note)
);

export const overblownNotes: { [key: string]: string[] } = {
  [BagpipeTypes.TinWhistle]: tinWhistleOverblownNotes,
};

export const notesMaps = {
  [BagpipeTypes.BelarusianTraditionalDuda]: belarusianTraditionalDudaNotes,
  [BagpipeTypes.BelarusianNONTraditionalDuda]:
    belarusianNONTraditionalDudaNotes,
  [BagpipeTypes.BelarusianOpenDuda]: belarusianOpenDudaNotes,
  [BagpipeTypes.Polish]: polishDudaNotes,
  [BagpipeTypes.Dudelsack]: dudelsackNotes,
  [BagpipeTypes.Highlander]: highlanderNotes,
  [BagpipeTypes.TinWhistle]: tinWhistleNotes,
  [BagpipeTypes.TripleChanter]: tripleChanterNotes,
  [BagpipeTypes.Silesian]: silesianNotes,
};

// Optional loudness of each chanter note, as a share of full velocity (1 = 100%).
// On the dudas the lowest notes sound too loud next to the top ones, so the
// velocity falls step by step from 100% on the top note to 50% on the lowest.
// Notes left out play at full velocity.
const belarusianTraditionalDudaVelocity: BagpipeNotesVelocity = {
  [SharpNotesEnum.E4]: 0.5,
  [SharpNotesEnum.G4]: 0.55,
  [SharpNotesEnum["G#4"]]: 0.6,
  [SharpNotesEnum.A4]: 0.65,
  [SharpNotesEnum.B4]: 0.7,
  [SharpNotesEnum.C5]: 0.75,
  [SharpNotesEnum["C#5"]]: 0.8,
  [SharpNotesEnum.D5]: 0.85,
  [SharpNotesEnum.E5]: 0.9,
  [SharpNotesEnum.F5]: 0.95,
  [SharpNotesEnum["F#5"]]: 1,
};

const polishDudaVelocity: BagpipeNotesVelocity = {
  [SharpNotesEnum.E4]: 0.5,
  [SharpNotesEnum["G#4"]]: 0.57,
  [SharpNotesEnum.A4]: 0.64,
  [SharpNotesEnum.B4]: 0.71,
  [SharpNotesEnum["C#5"]]: 0.79,
  [SharpNotesEnum.D5]: 0.86,
  [SharpNotesEnum.E5]: 0.93,
  [SharpNotesEnum["F#5"]]: 1,
};

const belarusianNONTraditionalDudaVelocity: BagpipeNotesVelocity = {
  [SharpNotesEnum.G4]: 0.5,
  [SharpNotesEnum["G#4"]]: 0.55,
  [SharpNotesEnum.A4]: 0.59,
  [SharpNotesEnum.B4]: 0.64,
  [SharpNotesEnum.C5]: 0.68,
  [SharpNotesEnum["C#5"]]: 0.73,
  [SharpNotesEnum.D5]: 0.77,
  [SharpNotesEnum.E5]: 0.82,
  [SharpNotesEnum.F5]: 0.86,
  [SharpNotesEnum["F#5"]]: 0.91,
  [SharpNotesEnum.G5]: 0.95,
  [SharpNotesEnum.A5]: 1,
};

const belarusianOpenDudaVelocity: BagpipeNotesVelocity = {
  [SharpNotesEnum.G4]: 0.5,
  [SharpNotesEnum["G#4"]]: 0.55,
  [SharpNotesEnum.A4]: 0.59,
  [SharpNotesEnum.B4]: 0.64,
  [SharpNotesEnum.C5]: 0.68,
  [SharpNotesEnum["C#5"]]: 0.73,
  [SharpNotesEnum.D5]: 0.77,
  [SharpNotesEnum.E5]: 0.82,
  [SharpNotesEnum.F5]: 0.86,
  [SharpNotesEnum["F#5"]]: 0.91,
  [SharpNotesEnum.G5]: 0.95,
  [SharpNotesEnum.A5]: 1,
};

const silesianVelocity: BagpipeNotesVelocity = {
  [SharpNotesEnum.G4]: 0.5,
  [SharpNotesEnum.A4]: 0.57,
  [SharpNotesEnum.B4]: 0.64,
  [SharpNotesEnum["C#5"]]: 0.71,
  [SharpNotesEnum.D5]: 0.79,
  [SharpNotesEnum.E5]: 0.86,
  [SharpNotesEnum["F#5"]]: 0.93,
  [SharpNotesEnum.G5]: 1,
};

export const notesVelocities: { [key: string]: BagpipeNotesVelocity } = {
  [BagpipeTypes.BelarusianTraditionalDuda]: belarusianTraditionalDudaVelocity,
  [BagpipeTypes.BelarusianNONTraditionalDuda]: belarusianNONTraditionalDudaVelocity,
  [BagpipeTypes.BelarusianOpenDuda]: belarusianOpenDudaVelocity,
  [BagpipeTypes.Polish]: polishDudaVelocity,
  [BagpipeTypes.Silesian]: silesianVelocity,
};
