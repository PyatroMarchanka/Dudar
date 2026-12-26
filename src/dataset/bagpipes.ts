import { fingersMaps } from "./bagpipesFingersMaps";
import { bagpipesImagesProperties } from "./bagpipesImageProperties";
import { notesMaps, notesVelocities, overblownNotes } from "./bagpipesNotesMaps";
import { BagpipeConfig, BagpipeTypes } from "../interfaces";
import { holesPositions } from "./bagpipesHolesPositions";
import { bagpipeImages } from "./bagpipeImages";
import { bagpipesNotesToLines } from "./bagpipesNotesToHoles";
import { getTranslationKeyByBagpipeType } from "../interfaces/enumUtils";

const bagpipeNames = {
  [BagpipeTypes.BelarusianTraditionalDuda]: getTranslationKeyByBagpipeType(
    BagpipeTypes.BelarusianTraditionalDuda
  ),
  [BagpipeTypes.Polish]: getTranslationKeyByBagpipeType(BagpipeTypes.Polish),
  [BagpipeTypes.BelarusianNONTraditionalDuda]: getTranslationKeyByBagpipeType(
    BagpipeTypes.BelarusianNONTraditionalDuda
  ),
  [BagpipeTypes.BelarusianOpenDuda]: getTranslationKeyByBagpipeType(
    BagpipeTypes.BelarusianOpenDuda
  ),
  [BagpipeTypes.Dudelsack]: getTranslationKeyByBagpipeType(BagpipeTypes.Dudelsack),
  [BagpipeTypes.Highlander]: getTranslationKeyByBagpipeType(BagpipeTypes.Highlander),
  [BagpipeTypes.TinWhistle]: getTranslationKeyByBagpipeType(BagpipeTypes.TinWhistle),
  [BagpipeTypes.TripleChanter]: getTranslationKeyByBagpipeType(BagpipeTypes.TripleChanter),
};

// Bagpipes whose chanter can sound two notes at once: the Koza podhalańska opens
// its f1 bore under the melody bore. Melodies with notes at the same time are
// only for them (see findBagpipesForSong).
export const polyphonicBagpipes: BagpipeTypes[] = [BagpipeTypes.TripleChanter];

const getBagpipeData = (bagpipeType: BagpipeTypes): BagpipeConfig => {
  return {
    name: bagpipeNames[bagpipeType],
    type: bagpipeType,
    notesMap: notesMaps[bagpipeType],
    holesPositions: holesPositions[bagpipeType],
    imagesProperties: bagpipesImagesProperties[bagpipeType],
    images: bagpipeImages[bagpipeType],
    notesToLines: bagpipesNotesToLines[bagpipeType],
    fingersMaps: fingersMaps[bagpipeType],
    overblownNotes: overblownNotes[bagpipeType],
    notesVelocity: notesVelocities[bagpipeType],
    polyphonic: polyphonicBagpipes.includes(bagpipeType),
  };
};

export const bagpipes: { [key: string]: BagpipeConfig } = {
  [BagpipeTypes.BelarusianTraditionalDuda]: getBagpipeData(BagpipeTypes.BelarusianTraditionalDuda),
  [BagpipeTypes.BelarusianNONTraditionalDuda]: getBagpipeData(
    BagpipeTypes.BelarusianNONTraditionalDuda
  ),
  [BagpipeTypes.Polish]: getBagpipeData(BagpipeTypes.Polish),
  [BagpipeTypes.BelarusianOpenDuda]: getBagpipeData(BagpipeTypes.BelarusianOpenDuda),
  [BagpipeTypes.Dudelsack]: getBagpipeData(BagpipeTypes.Dudelsack),
  [BagpipeTypes.Highlander]: getBagpipeData(BagpipeTypes.Highlander),
  [BagpipeTypes.TinWhistle]: getBagpipeData(BagpipeTypes.TinWhistle),
  [BagpipeTypes.TripleChanter]: getBagpipeData(BagpipeTypes.TripleChanter),
};

// Share of full velocity for a chanter note ("E4"), from the bagpipe's notesVelocity.
// Takes the fingered note, before transpose. Notes without an entry play at 1.
export const getNoteVelocity = (bagpipeType: BagpipeTypes, note: string): number =>
  bagpipes[bagpipeType]?.notesVelocity?.[note] ?? 1;

// The holes (or fingers) covered while `notes` sound together: a hole is open
// when any of the notes opens it. Notes the map has no fingering for are left out.
export const coveredHoles = (map: { [note: string]: number[] }, notes: string[]): number[] | undefined => {
  const fingerings = notes.filter((note) => note in map).map((note) => map[note]);
  if (!fingerings.length) return undefined;
  return fingerings.reduce((covered, holes) => covered.filter((hole) => holes.includes(hole)));
};

// The notes of an active note to finger: the note itself, plus the ones still
// sounding with it on a bagpipe that can play them together
export const activeNoteNames = (
  bagpipeType: BagpipeTypes,
  activeNote: { note: string; octave: number; chord?: string[] }
): string[] => [
  activeNote.note + activeNote.octave,
  ...(bagpipes[bagpipeType]?.polyphonic ? activeNote.chord ?? [] : []),
];
