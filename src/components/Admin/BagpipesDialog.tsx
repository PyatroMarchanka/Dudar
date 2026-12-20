import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@material-ui/core';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { adminSongsApi } from '../../api/adminSongs';
import { describeAdminError } from '../../api/adminMelodies';
import { Song } from '../../dataset/songs/interfaces';
import { basicVersionId, MAIN_VERSION, songBagpipes, versionBagpipes } from '../../dataset/songs/versions';
import { BagpipeTypes } from '../../interfaces';
import { getTranslationKeyByBagpipeType } from '../../interfaces/enumUtils';
import { routes } from '../../router/routes';

// '' = the song's own notes (the main version)
type VersionId = string;

interface Draft {
  // version id -> the bagpipes it is for
  bagpipes: Record<VersionId, BagpipeTypes[]>;
  // bagpipe -> its basic version
  basic: Partial<Record<BagpipeTypes, VersionId>>;
}

const ALL_BAGPIPES = Object.values(BagpipeTypes);

const draftOf = (song: Song): Draft => {
  const ids = ['', ...(song.versions ?? []).map((version) => version._id)];
  const bagpipes: Draft['bagpipes'] = {};
  ids.forEach((id) => (bagpipes[id] = versionBagpipes(song, id)));
  const basic: Draft['basic'] = {};
  songBagpipes(song).forEach((bagpipe) => (basic[bagpipe] = basicVersionId(song, bagpipe)));
  return { bagpipes, basic };
};

const versionsFor = (draft: Draft, bagpipe: BagpipeTypes) =>
  Object.keys(draft.bagpipes).filter((id) => draft.bagpipes[id].includes(bagpipe));

// The editor of a version's notes ('' = the song's own notes)
export const notesEditorPath = (song: Song, versionId: VersionId) =>
  `${routes.adminSongNotes}/${song._id}${versionId ? `?v=${encodeURIComponent(versionId)}` : ''}`;

interface Props {
  song: Song;
  open: boolean;
  onClose: () => void;
  onSaved: (song: Song) => void;
}

// Which version is for which bagpipe, and the one basic version on each bagpipe.
// One card per bagpipe; a bagpipe without a version can get one copied from another.
export const BagpipesDialog = ({ song, open, onClose, onSaved }: Props) => {
  const { t } = useTranslation('translation');
  const history = useHistory();
  const [draft, setDraft] = useState<Draft>(() => draftOf(song));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [copyFrom, setCopyFrom] = useState<Partial<Record<BagpipeTypes, VersionId>>>({});

  useEffect(() => {
    if (open) {
      setDraft(draftOf(song));
      setMessage(undefined);
    }
  }, [open, song]);

  const initial = useMemo(() => draftOf(song), [song]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const bagpipeName = (bagpipe: BagpipeTypes) => String(t(`dudas.${getTranslationKeyByBagpipeType(bagpipe)}`));
  const versionName = (id: VersionId) =>
    id
      ? (song.versions?.find((version) => version._id === id)?.label ?? id)
      : `Main${song.versionLabel ? ` (${song.versionLabel})` : ''}`;
  const allIds = Object.keys(draft.bagpipes);

  const toggle = (bagpipe: BagpipeTypes, id: VersionId) =>
    setDraft((current) => {
      const has = current.bagpipes[id].includes(bagpipe);
      const bagpipes = {
        ...current.bagpipes,
        [id]: has ? current.bagpipes[id].filter((item) => item !== bagpipe) : [...current.bagpipes[id], bagpipe],
      };
      const next = { bagpipes, basic: { ...current.basic } };
      const left = versionsFor(next, bagpipe);
      // The first version for a bagpipe becomes its basic one; taking the basic one away hands it on
      if (!left.length) delete next.basic[bagpipe];
      else if (next.basic[bagpipe] === undefined || !left.includes(next.basic[bagpipe]!)) next.basic[bagpipe] = left[0];
      return next;
    });

  const makeBasic = (bagpipe: BagpipeTypes, id: VersionId) =>
    setDraft((current) => ({ ...current, basic: { ...current.basic, [bagpipe]: id } }));

  const save = async () => {
    if (!song._id) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const versions: Record<string, string[]> = {};
      allIds.filter(Boolean).forEach((id) => (versions[id] = draft.bagpipes[id]));
      const basicVersions: Record<string, string> = {};
      (Object.keys(draft.basic) as BagpipeTypes[]).forEach((bagpipe) => {
        basicVersions[bagpipe] = draft.basic[bagpipe] || MAIN_VERSION;
      });
      onSaved(
        await adminSongsApi.saveBagpipes(song._id, { mainBagpipes: draft.bagpipes[''], versions, basicVersions })
      );
      setMessage('Saved');
    } catch (error) {
      setMessage(describeAdminError(error));
    } finally {
      setBusy(false);
    }
  };

  const createVersion = async (bagpipe: BagpipeTypes) => {
    if (!song._id) return;
    const from = copyFrom[bagpipe] ?? '';
    setBusy(true);
    setMessage(undefined);
    try {
      const { song: updated, versionId } = await adminSongsApi.copyVersion(song._id, {
        from: from || MAIN_VERSION,
        bagpipesToPlay: [bagpipe],
        label: bagpipeName(bagpipe),
      });
      onSaved(updated);
      // Straight to its notes, to fit them to the new bagpipe
      history.push(`${notesEditorPath(updated, versionId)}&bagpipe=${bagpipe}`);
    } catch (error) {
      setMessage(describeAdminError(error));
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" scroll="body">
      <Body>
        <h2>Bagpipes &amp; versions</h2>
        <p className="song">{song.name}</p>
        <p className="hint">
          Tick the versions each bagpipe has. One of them is basic (★): it opens by default on that bagpipe; the others
          are additional. A bagpipe with no version doesn't list this melody.
        </p>
        {ALL_BAGPIPES.map((bagpipe) => {
          const ids = versionsFor(draft, bagpipe);
          const wasThere = songBagpipes(song).includes(bagpipe);
          return (
            <Card key={bagpipe} className={ids.length ? '' : 'empty'}>
              <h3>
                {bagpipeName(bagpipe)} <code>{bagpipe}</code>
              </h3>
              {!ids.length && (
                <p className={wasThere ? 'warning' : 'none'}>
                  {wasThere ? 'No version left: the melody will leave this catalog.' : 'No version'}{' '}
                  <select
                    value=""
                    onChange={(e) =>
                      e.target.value !== '' && toggle(bagpipe, e.target.value === MAIN_VERSION ? '' : e.target.value)
                    }
                    disabled={busy}
                    aria-label={`Add an existing version to ${bagpipe}`}
                  >
                    <option value="">Add an existing version…</option>
                    {allIds.map((id) => (
                      <option key={id || 'main'} value={id || MAIN_VERSION}>
                        {versionName(id)}
                      </option>
                    ))}
                  </select>
                </p>
              )}
              {/* A bagpipe without a version shows only the select above, to keep the dialog short */}
              {(ids.length ? allIds : []).map((id) => {
                const checked = draft.bagpipes[id].includes(bagpipe);
                const isBasic = checked && draft.basic[bagpipe] === id;
                return (
                  <Row key={id || 'main'}>
                    <label>
                      <input type="checkbox" checked={checked} onChange={() => toggle(bagpipe, id)} disabled={busy} />{' '}
                      {versionName(id)}
                    </label>
                    {checked &&
                      (isBasic ? (
                        <span className="basic">★ basic</span>
                      ) : (
                        <button type="button" className="link" onClick={() => makeBasic(bagpipe, id)} disabled={busy}>
                          make basic
                        </button>
                      ))}
                  </Row>
                );
              })}
              <CreateRow>
                <span>New version from</span>
                <select
                  value={copyFrom[bagpipe] ?? ''}
                  onChange={(e) => setCopyFrom((current) => ({ ...current, [bagpipe]: e.target.value }))}
                  disabled={busy}
                >
                  {allIds.map((id) => (
                    <option key={id || 'main'} value={id}>
                      {versionName(id)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => createVersion(bagpipe)}
                  disabled={busy || dirty}
                  title={dirty ? 'Save your changes first' : undefined}
                >
                  Create
                </button>
              </CreateRow>
            </Card>
          );
        })}
        {dirty && <p className="hint">Save your changes before creating a version.</p>}
        {message && <p className="message">{message}</p>}
        <Actions>
          <button type="button" onClick={onClose} disabled={busy}>
            Close
          </button>
          <button type="button" className="primary" onClick={save} disabled={busy || !dirty}>
            Save
          </button>
        </Actions>
      </Body>
    </Dialog>
  );
};

const Body = styled.div`
  padding: 16px 20px 20px;
  font-family: Arial, sans-serif;

  h2 {
    margin: 0 0 4px;
  }

  .song {
    margin: 0 0 8px;
    font-weight: bold;
  }

  .hint {
    margin: 0 0 12px;
    font-size: 13px;
    color: #555;
    line-height: 1.4;
  }

  .message {
    padding: 8px 10px;
    border-radius: 6px;
    background: #fff8e1;
  }
`;

const Card = styled.section`
  margin-bottom: 10px;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;

  &.empty {
    background: #fafafa;
  }

  h3 {
    margin: 0 0 6px;
    font-size: 15px;
  }

  code {
    font-size: 12px;
    color: #777;
  }

  .none {
    margin: 0 0 4px;
    font-size: 13px;
    color: #888;
  }

  .warning {
    margin: 0 0 4px;
    font-size: 13px;
    color: #c62828;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
  font-size: 14px;

  label {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .basic {
    color: #e65100;
    font-weight: bold;
    white-space: nowrap;
  }

  .link {
    padding: 0;
    border: none;
    background: none;
    color: #00796b;
    text-decoration: underline;
    cursor: pointer;
    white-space: nowrap;
  }
`;

const CreateRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed #ddd;
  font-size: 13px;

  select {
    max-width: 200px;
  }
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;

  button {
    padding: 6px 14px;
    border: 1px solid #009879;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
  }

  .primary {
    background: #009879;
    color: #fff;
  }

  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;
