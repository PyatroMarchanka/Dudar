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

// True when the melody has two notes sounding together, like the Koza's f1
// bore held under the melody. A short overlap where one note runs into the next
// (legato, common in recorded files) doesn't count: two different notes must
// sound together for at least a 16th note and for at least half of the shorter one.
export const hasSimultaneousNotes = (midi: Midi): boolean => {
  const notes = midi?.tracks.filter((track) => track.notes.length)[0]?.notes;
  if (!notes) {
    return false;
  }
  const minOverlap = (midi.header.ppq || 480) / 4;
  const sorted = [...notes].sort((a, b) => a.ticks - b.ticks);
  return sorted.some((note, i) =>
    sorted.slice(i + 1).some((next) => {
      if (next.ticks >= note.ticks + note.durationTicks) return false;
      // The same pitch twice is a doubled note, not two notes
      if (next.midi === note.midi) return false;
      const overlap = Math.min(note.ticks + note.durationTicks, next.ticks + next.durationTicks) - next.ticks;
      return overlap >= minOverlap && overlap * 2 >= Math.min(note.durationTicks, next.durationTicks);
    })
  );
};

export const findBagpipesForSong = (midi: Midi): BagpipeTypes[] => {
  const songNotesFromMidi = getSongNotesWithOctaveFromMidi(midi);
  // Notes at the same time are only for a bagpipe that can play them together
  const isPolyphonic = hasSimultaneousNotes(midi);
  const filteredBagpipesForSong = bagpipeNotesMaps.filter(
    ({ bagpipeNotes, bagpipeType }) =>
      (!isPolyphonic || bagpipes[bagpipeType].polyphonic) &&
      !songNotesFromMidi.filter((note) => !bagpipeNotes.includes(note)).length
  );

  const bagpipesForSong = filteredBagpipesForSong.map(({ bagpipeType }) => bagpipeType);

  return bagpipesForSong;
};
