import { Midi } from '@tonejs/midi';
import { TimeSignatures } from '../../dataset/songs/interfaces';
import { BagpipeTypes } from '../../interfaces';
import { findBagpipesForMelody, notesOfBagpipe } from './catalogMelody';
import { BAGPIPE_TONIC, keyToTranspose, MelodyRoll, ROLL_TIME_SIGNATURES, transposeRoll } from './melodyRoll';
import { midiToRoll } from './midiToRoll';
import { abcToMidi } from './abcToMidi';

// A melody file is a few KB; this only stops someone loading a huge file into the page
export const MAX_MIDI_FILE_BYTES = 512 * 1024;

export type MidiFileErrorCode = 'tooLarge' | 'unreadable';

export class MidiFileError extends Error {
  constructor(
    public code: MidiFileErrorCode,
    message: string
  ) {
    super(message);
  }
}

export interface MidiFileMelody {
  roll: MelodyRoll;
  // The track or file name, for the title field
  title: string;
  // Every bagpipe that can play all the notes, checked like an admin does before
  // approving. Empty when none can: the melody can still be fixed in the editor.
  bagpipes: BagpipeTypes[];
  // Things the conversion could not keep (extra tracks, tempo changes, ...)
  warnings: string[];
}

const titleOf = (midi: Midi, fileName: string) =>
  (midi.name || midi.tracks.find((track) => track.notes.length)?.name || fileName.replace(/\.(mid|midi)$/i, ''))
    .trim()
    .slice(0, 200);

// The file's own meter when the editor knows it, otherwise 4/4 like the player falls back to
const timeSignatureOf = (midi: Midi): TimeSignatures => {
  const meter = midi.header.timeSignatures[0]?.timeSignature;
  const value = meter ? (`${meter[0]}/${meter[1]}` as TimeSignatures) : undefined;
  return value && ROLL_TIME_SIGNATURES.includes(value) ? value : '4/4';
};

// Pitch class (0 = C) of the key a file is said to be in. Defaults to A, the key melodies are stored in.
export const DEFAULT_MIDI_TONIC = BAGPIPE_TONIC;

// Turns an uploaded .mid file into a piano-roll melody, the format the melody
// editor saves, so it plays, edits and goes through review like a drawn melody.
// `tonic` is the key the user says the file is in: the notes are moved to A
// (by the shorter way, e.g. G goes 2 semitones up) before the bagpipes are
// checked, and the key is kept as the roll's tonic, as the editor does.
// Throws a MidiFileError when the file can't be read or no bagpipe can play it.
export const midiFileToMelody = (
  buffer: ArrayBuffer,
  fileName: string,
  preferredBagpipe: BagpipeTypes,
  tonic: number = DEFAULT_MIDI_TONIC
): MidiFileMelody => {
  if (buffer.byteLength > MAX_MIDI_FILE_BYTES) {
    throw new MidiFileError('tooLarge', `The file is too large (max ${MAX_MIDI_FILE_BYTES / 1024} KB)`);
  }

  let midi: Midi;
  try {
    midi = new Midi(buffer);
  } catch (error) {
    throw new MidiFileError('unreadable', 'This is not a MIDI file');
  }

  let converted: ReturnType<typeof midiToRoll>;
  try {
    converted = midiToRoll(buffer, {
      bagpipeType: preferredBagpipe,
      timeSignature: timeSignatureOf(midi),
      keyTranspose: keyToTranspose(tonic),
    });
  } catch (error: any) {
    throw new MidiFileError('unreadable', error?.message || 'This is not a MIDI file');
  }

  const title = titleOf(midi, fileName);
  const { roll, bagpipes } = fitOctave(converted.roll, title, preferredBagpipe);

  // Written on the user's own bagpipe when it can play the tune (or none can), otherwise on the first one that can
  const bagpipeType = !bagpipes.length || bagpipes.includes(preferredBagpipe) ? preferredBagpipe : bagpipes[0];
  return { roll: { ...roll, bagpipeType }, title, bagpipes, warnings: converted.warnings };
};

// Whole-octave moves tried, nearest first
const OCTAVE_SHIFTS = [0, 12, -12, 24, -24, 36, -36];

// The file's octave says little: the player only moves its lowest octave to 4,
// counted from C, so a tune from C5 up lands on C4, below every bagpipe. Tries
// the melody an octave or more up and down and keeps the nearest octave that
// the most bagpipes can play. When none can, the octave where most notes fit
// the user's bagpipe, so the editor shows as much of it as it can.
export const fitOctave = (roll: MelodyRoll, title: string, preferredBagpipe: BagpipeTypes) => {
  const preferredNotes = new Set(notesOfBagpipe(preferredBagpipe));
  let best: { roll: MelodyRoll; bagpipes: BagpipeTypes[]; fitting: number } | undefined;
  for (const shift of OCTAVE_SHIFTS) {
    const shifted = transposeRoll(roll, shift);
    if (shift && shifted === roll) continue;
    const bagpipes = findBagpipesForMelody({ format: 'roll', roll: shifted }, title);
    const fitting = shifted.notes.filter(([pitch]) => preferredNotes.has(pitch)).length;
    if (
      !best ||
      bagpipes.length > best.bagpipes.length ||
      (!bagpipes.length && !best.bagpipes.length && fitting > best.fitting)
    ) {
      best = { roll: shifted, bagpipes, fitting };
    }
  }
  return best!;
};

// An ABC melody as editable notes, for the editor when no bagpipe can play it
// as written. Played on the user's bagpipe like the player does (rearranged onto
// its fingering), then moved to the octave that fits best.
export const abcToMelody = (abc: string, preferredBagpipe: BagpipeTypes): MidiFileMelody => {
  const { buffer, song } = abcToMidi(abc, {
    instrument: { transpose: 0, playableNotes: notesOfBagpipe(preferredBagpipe) },
  });
  const timeSignature = ROLL_TIME_SIGNATURES.includes(song.timeSignature) ? song.timeSignature : '4/4';
  const converted = midiToRoll(buffer, {
    bagpipeType: preferredBagpipe,
    timeSignature,
    bpm: song.originalTempo ? Math.round(Number(song.originalTempo) / 2) : undefined,
  });
  const { roll, bagpipes } = fitOctave(converted.roll, song.name, preferredBagpipe);
  return { roll: { ...roll, bagpipeType: preferredBagpipe }, title: song.name, bagpipes, warnings: converted.warnings };
};
