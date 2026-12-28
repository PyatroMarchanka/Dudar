import { Midi } from '@tonejs/midi';
import { notesMaps } from '../../dataset/bagpipesNotesMaps';
import { BagpipeTypes, SharpNotesEnum } from '../../interfaces';
import { convertNoteToMidiPitch } from './noteUtils';

// Is every note of the melody (the first track with notes) one the instrument has,
// as the file writes it? Such a file is played and fingered as it is. Only other
// files get their lowest octave moved to 4 (fixMidiDataOctaves), which would put a
// whistle tune that starts above the low tonic (say on G for a D whistle) an
// octave too low.
export const isWrittenForInstrument = (midi: Midi, bagpipeType: BagpipeTypes) => {
  const notes = midi.tracks.find((track) => track.notes.length)?.notes;
  const map = notesMaps[bagpipeType];
  if (!notes || !map) return false;
  const playable = new Set(Object.keys(map).map((note) => convertNoteToMidiPitch(note as SharpNotesEnum)));
  return notes.every((note) => playable.has(note.midi));
};
