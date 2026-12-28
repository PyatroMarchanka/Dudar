import { fingersMaps } from "./bagpipesFingersMaps";
import { bagpipesImagesProperties } from "./bagpipesImageProperties";
import { notesMaps, notesVelocities, overblownNotes } from "./bagpipesNotesMaps";
import { BagpipeConfig, BagpipeTypes, SharpNotesEnum } from "../interfaces";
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
  [BagpipeTypes.Silesian]: getTranslationKeyByBagpipeType(BagpipeTypes.Silesian),
};

// Bagpipes whose chanter can sound two notes at once, with the notes of their
// second bore. The Koza podhalańska opens its one-hole bore (f1, written A4)
// under the melody bore, so it can sound f1 plus one melody note, never two
// melody notes. Melodies with notes at the same time are only for them (see
// findBagpipesForSong).
const secondBoreNotes: { [key in BagpipeTypes]?: string[] } = {
  [BagpipeTypes.TripleChanter]: [SharpNotesEnum.A4],
};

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
    polyphonic: !!secondBoreNotes[bagpipeType],
    secondBoreNotes: secondBoreNotes[bagpipeType],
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
  [BagpipeTypes.Silesian]: getBagpipeData(BagpipeTypes.Silesian),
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

// The notes of an active note to finger: the note itself, plus the one of the
// other bore still sounding with it, on a bagpipe that has a second bore
// (on the Koza: a melody note plus f1, or f1 plus a melody note)
export const activeNoteNames = (
  bagpipeType: BagpipeTypes,
  activeNote: { note: string; octave: number; chord?: string[] }
): string[] => {
  const note = activeNote.note + activeNote.octave;
  const secondBore = bagpipes[bagpipeType]?.secondBoreNotes;
  if (!secondBore || !activeNote.chord?.length) return [note];
  const isSecondBore = secondBore.includes(note);
  const other = activeNote.chord.filter((chordNote) => secondBore.includes(chordNote) !== isSecondBore).pop();
  return other ? [note, other] : [note];
};
