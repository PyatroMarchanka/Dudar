import { Midi } from "@tonejs/midi";
import { BagpipeTypes, SharpNotesEnum } from "../../interfaces";
import { bagpipes } from "../../dataset/bagpipes";
import _ from "lodash";

export const getSongNotesWithOctaveFromMidi = (midi: Midi): SharpNotesEnum[] => {
  const notes = midi?.tracks.filter((track) => track.notes.length)[0].notes;
  const notesObject = {} as any;

  if (!notes) {
    return [];
  }

  notes.forEach((note) => {
    const noteWthOctave = note.pitch + note.octave;
    if (!(noteWthOctave in notesObject)) {
      notesObject[noteWthOctave] = noteWthOctave;
    }
  });

  return Object.keys(notesObject) as SharpNotesEnum[];
};

const bagpipeNotesMaps = Object.values(BagpipeTypes).map((bagpipeType) => ({
  bagpipeNotes: Object.keys(bagpipes[bagpipeType].notesMap),
  bagpipeType,
}));

// The pairs of different notes in the melody that sound together ("A4", "B4"),
// like the Koza's f1 bore held under the melody. A short overlap where one note
// runs into the next (legato, common in recorded files) doesn't count: two
// different notes must sound together for at least a 16th note and for at
// least half of the shorter one.
export const getSimultaneousNotes = (midi: Midi): [string, string][] => {
  const notes = midi?.tracks.filter((track) => track.notes.length)[0]?.notes;
  if (!notes) {
    return [];
  }
  const minOverlap = (midi.header.ppq || 480) / 4;
  const sorted = [...notes].sort((a, b) => a.ticks - b.ticks);
  const pairs: [string, string][] = [];
  sorted.forEach((note, i) =>
    sorted.slice(i + 1).forEach((next) => {
      if (next.ticks >= note.ticks + note.durationTicks) return;
      // The same pitch twice is a doubled note, not two notes
      if (next.midi === note.midi) return;
      const overlap = Math.min(note.ticks + note.durationTicks, next.ticks + next.durationTicks) - next.ticks;
      if (overlap >= minOverlap && overlap * 2 >= Math.min(note.durationTicks, next.durationTicks)) {
        pairs.push([note.pitch + note.octave, next.pitch + next.octave]);
      }
    })
  );
  return pairs;
};

export const hasSimultaneousNotes = (midi: Midi): boolean => getSimultaneousNotes(midi).length > 0;

// Can the bagpipe sound these pairs of notes together: each pair must be one
// note of its second bore and one melody note. Two melody notes, or two second
// bore notes, can't sound together, and so neither can three notes.
const canPlayTogether = (bagpipeType: BagpipeTypes, pairs: [string, string][]) => {
  const secondBore = bagpipes[bagpipeType].secondBoreNotes;
  return (
    !pairs.length ||
    (!!secondBore && pairs.every(([a, b]) => secondBore.includes(a) !== secondBore.includes(b)))
  );
};

export const findBagpipesForSong = (midi: Midi): BagpipeTypes[] => {
  const songNotesFromMidi = getSongNotesWithOctaveFromMidi(midi);
  // Notes at the same time are only for a bagpipe that can play them together
  const simultaneous = getSimultaneousNotes(midi);
  const filteredBagpipesForSong = bagpipeNotesMaps.filter(
    ({ bagpipeNotes, bagpipeType }) =>
      canPlayTogether(bagpipeType, simultaneous) &&
      !songNotesFromMidi.filter((note) => !bagpipeNotes.includes(note)).length
  );

  const bagpipesForSong = filteredBagpipesForSong.map(({ bagpipeType }) => bagpipeType);

  return bagpipesForSong;
};
