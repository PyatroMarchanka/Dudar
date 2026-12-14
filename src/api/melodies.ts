import { links } from './links';
import { userClient } from './user';
import { withAuth } from './utils';
import { MelodyRoll } from '../utils/midiUtils/melodyRoll';
import { track } from '../utils/gtm';

// draft: only the owner sees it. pending: sent for review. approved: in the
// song catalog. rejected: sent back by an admin.
export type ReviewStatus = 'draft' | 'pending' | 'approved' | 'rejected';

// What the owner tells about their melody. Plain text; an admin checks it
// and it goes into the catalog song when the melody is approved.
export interface MelodyLink {
  type: 'Audio' | 'Video' | 'Other';
  name: string;
  url: string;
}

export interface MelodyInfo {
  about?: string;
  lyrics?: string;
  // A SongTypes value
  type?: string;
  transcribedBy?: string;
  links?: MelodyLink[];
}

export interface UserMelody {
  id: string;
  title: string;
  // "abc": typed as ABC notation; "roll": drawn in the piano-roll editor
  format: 'abc' | 'roll';
  abc?: string;
  roll?: MelodyRoll;
  reviewStatus?: ReviewStatus;
  // Only for the owner and admins
  info?: MelodyInfo;
  // Only in the owner's own list
  submittedAt?: string;
  reviewedAt?: string;
  reviewComment?: string;
  createdAt: string;
  updatedAt: string;
}

export type MelodyInput =
  | { title: string; format?: 'abc'; abc: string }
  | { title: string; format: 'roll'; roll: MelodyRoll };

// Melodies users made themselves, either as ABC notation or drawn in the
// piano-roll editor. Both are converted to MIDI in the browser when played
// (abcToMidi / rollToMidi).
export const melodiesApi = {
  getMyMelodies: async (): Promise<UserMelody[]> => {
    const res = await userClient.get<{ melodies: UserMelody[] }>(links.melodies, withAuth());
    return res.data.melodies;
  },

  // Open without login, so a melody link can be shared
  getMelody: async (id: string): Promise<UserMelody> => {
    const res = await userClient.get<UserMelody>(`${links.melodies}/${encodeURIComponent(id)}`);
    return res.data;
  },

  addMelody: async (melody: MelodyInput): Promise<UserMelody> => {
    const res = await userClient.post<UserMelody>(links.melodies, melody, withAuth());
    track('melody_save', { is_new: true });
    return res.data;
  },

  updateMelody: async (id: string, melody: MelodyInput): Promise<UserMelody> => {
    const res = await userClient.put<UserMelody>(`${links.melodies}/${encodeURIComponent(id)}`, melody, withAuth());
    track('melody_save', { is_new: false });
    return res.data;
  },

  // Description, lyrics, type and links. Saving them on an approved melody sends it back to draft.
  updateMelodyInfo: async (id: string, info: MelodyInfo): Promise<UserMelody> => {
    const res = await userClient.put<UserMelody>(`${links.melodies}/${encodeURIComponent(id)}/info`, info, withAuth());
    track('melody_info_save');
    return res.data;
  },

  removeMelody: async (id: string): Promise<void> => {
    await userClient.delete(`${links.melodies}/${encodeURIComponent(id)}`, withAuth());
  },

  // Send a saved draft (or a rejected melody) to the admins
  submitMelody: async (id: string): Promise<UserMelody> => {
    const res = await userClient.post<UserMelody>(`${links.melodies}/${encodeURIComponent(id)}/submit`, {}, withAuth());
    track('melody_submit');
    return res.data;
  },

  withdrawMelody: async (id: string): Promise<UserMelody> => {
    const res = await userClient.post<UserMelody>(
      `${links.melodies}/${encodeURIComponent(id)}/withdraw`,
      {},
      withAuth()
    );
    return res.data;
  },
};

export const reviewStatusOf = (melody?: { reviewStatus?: ReviewStatus }): ReviewStatus =>
  melody?.reviewStatus || 'draft';

// The server answers validation failures with { error: "..." }
export const getMelodyError = (error: any): string | undefined => error?.response?.data?.error;
