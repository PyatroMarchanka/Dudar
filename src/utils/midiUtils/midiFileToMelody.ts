import { Midi } from '@tonejs/midi';
import { TimeSignatures } from '../../dataset/songs/interfaces';
import { BagpipeTypes } from '../../interfaces';
import { findBagpipesForMelody } from './catalogMelody';
import { MelodyRoll, ROLL_TIME_SIGNATURES } from './melodyRoll';
import { midiToRoll } from './midiToRoll';

// A melody file is a few KB; this only stops someone loading a huge file into the page
export const MAX_MIDI_FILE_BYTES = 512 * 1024;

export type MidiFileErrorCode = 'tooLarge' | 'unreadable' | 'noBagpipe';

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
  // Every bagpipe that can play all the notes, checked like an admin does before approving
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

// Turns an uploaded .mid file into a piano-roll melody, the format the melody
// editor saves, so it plays, edits and goes through review like a drawn melody.
// Throws a MidiFileError when the file can't be read or no bagpipe can play it.
export const midiFileToMelody = (
  buffer: ArrayBuffer,
  fileName: string,
  preferredBagpipe: BagpipeTypes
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
    converted = midiToRoll(buffer, { bagpipeType: preferredBagpipe, timeSignature: timeSignatureOf(midi) });
  } catch (error: any) {
    throw new MidiFileError('unreadable', error?.message || 'This is not a MIDI file');
  }

  const title = titleOf(midi, fileName);
  const bagpipes = findBagpipesForMelody({ format: 'roll', roll: converted.roll }, title);
  if (!bagpipes.length) {
    throw new MidiFileError('noBagpipe', 'No bagpipe can play all the notes of this melody');
  }

  // Written on the user's own bagpipe when it can play the tune, otherwise on the first one that can
  const bagpipeType = bagpipes.includes(preferredBagpipe) ? preferredBagpipe : bagpipes[0];
  return { roll: { ...converted.roll, bagpipeType }, title, bagpipes, warnings: converted.warnings };
};
