import React, { useEffect, useMemo, useState } from 'react';
import { Link, useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import { adminMelodiesApi, AdminMelody, CatalogFields, describeAdminError } from '../../api/adminMelodies';
import { reviewStatusOf } from '../../api/melodies';
import { songApi } from '../../api/songClient';
import { Song, SongTags, SongTypes, TimeSignatures, versionLevels } from '../../dataset/songs/interfaces';
import { getTranslationKeyByBagpipeType } from '../../interfaces/enumUtils';
import { routes } from '../../router/routes';
import { abcToMidi } from '../../utils/midiUtils';
import { findBagpipesForMelody } from '../../utils/midiUtils/catalogMelody';
import { ReviewBadge } from '../MyMelodies/ReviewBadge';
import { REVIEW_CHANGED_EVENT } from './AdminMenu';
import { BpmInput } from './BpmInput';
import { LinksEditor } from './LinksEditor';
import { MelodyInfo, MelodyLink } from '../../api/melodies';
import { cleanUrl, isEmptyLink } from '../../utils/melodyInfo';

const TIME_SIGNATURES: TimeSignatures[] = ['2/4', '3/4', '4/4', '5/4', '6/4', '6/8', '7/8', '8/8', '9/8', '10/8', '11/8', '12/8'];
const DEFAULT_BPM = 100;

// The approve form, in real BPM; sent as the catalog's double tempo
// Bagpipes aren't in it: they are found from the melody's notes
type CatalogForm = Omit<CatalogFields, 'originalTempo' | 'bagpipesToPlay' | 'links' | 'lyrycs'> & {
  bpm: number;
  lyrycs: string;
  links: MelodyLink[];
  // "version": add it as a version of the song `versionOf` instead of a song of its own
  mode: 'song' | 'version';
  versionOf: string;
  versionLabel: string;
  versionAuthor: string;
  versionLevel: string;
};

const formatDate = (date?: string) => (date ? new Date(date).toLocaleString() : '');

// What the melody itself says about its meter and tempo
const readMelody = (melody: AdminMelody): { timeSignature: string; bpm: number } => {
  if (melody.format === 'roll' && melody.roll) {
    return { timeSignature: melody.roll.timeSignature, bpm: melody.roll.bpm };
  }
  try {
    const { song } = abcToMidi(melody.abc ?? '');
    return {
      timeSignature: song.timeSignature,
      bpm: song.originalTempo ? Math.round(song.originalTempo / 2) : DEFAULT_BPM,
    };
  } catch (error) {
    return { timeSignature: '4/4', bpm: DEFAULT_BPM };
  }
};

// Links as the server takes them: no empty rows, normalized URLs, or the first bad one
const cleanLinks = (links: MelodyLink[]): MelodyLink[] | string => {
  const clean: MelodyLink[] = [];
  for (const link of links) {
    if (isEmptyLink(link)) continue;
    const url = cleanUrl(link.url);
    if (!url) return link.url;
    clean.push({ type: link.type, name: link.name.trim(), url });
  }
  return clean;
};

const copyLinks = (links?: { type: string; name: string; url: string }[]): MelodyLink[] =>
  (links ?? []).map((link) => ({ type: link.type as MelodyLink['type'], name: link.name ?? '', url: link.url ?? '' }));

// What the author wrote, in a few words, for the facts list
const describeInfo = (info?: MelodyInfo) =>
  [
    info?.type && 'type',
    info?.about && 'description',
    info?.lyrics && 'lyrics',
    info?.transcribedBy && 'transcribed by',
    info?.links?.length && `${info.links.length} link${info.links.length > 1 ? 's' : ''}`,
  ]
    .filter(Boolean)
    .join(', ');

// Prefilled from what the author wrote, then from the catalog song of an
// earlier approval, then from the melody's notes
const initialForm = (melody: AdminMelody, song: Song | null): CatalogForm => {
  const info = melody.info ?? {};
  return withInfo(baseForm(melody, song), info, song, melody);
};

const withInfo = (form: CatalogForm, info: MelodyInfo, song: Song | null, melody: AdminMelody): CatalogForm => {
  const version = melody.catalogVersionId
    ? song?.versions?.find((item) => item._id === melody.catalogVersionId)
    : undefined;
  return {
    ...form,
    type: info.type ?? form.type,
    about: info.about ?? form.about,
    lyrycs: info.lyrics ?? song?.lyrycs ?? '',
    transcribedBy: info.transcribedBy ?? form.transcribedBy,
    links: copyLinks(info.links ?? (version ? version.links : song?.links)),
  };
};

const baseForm = (melody: AdminMelody, song: Song | null): CatalogForm => {
  const version = melody.catalogVersionId
    ? song?.versions?.find((item) => item._id === melody.catalogVersionId)
    : undefined;
  const versionFields = {
    mode: (melody.catalogVersionId ? 'version' : 'song') as CatalogForm['mode'],
    versionOf: melody.catalogVersionId && song?._id ? song._id : '',
    versionLabel: version?.label ?? melody.title,
    versionAuthor: version?.author ?? melody.ownerName ?? '',
    versionLevel: version?.level ?? '',
  };
  if (song && version) {
    return {
      ...versionFields,
      name: song.name,
      type: song.type,
      timeSignature: version.timeSignature,
      bpm: version.originalTempo ? Math.round(Number(version.originalTempo) / 2) : DEFAULT_BPM,
      labels: song.labels ?? [],
      about: song.about ?? '',
      transcribedBy: version.transcribedBy ?? melody.ownerName ?? '',
      lyrycs: '',
      links: [],
    };
  }
  if (song) {
    return {
      ...versionFields,
      name: song.name,
      type: song.type,
      timeSignature: song.timeSignature,
      bpm: song.originalTempo ? Math.round(Number(song.originalTempo) / 2) : DEFAULT_BPM,
      labels: song.labels ?? [],
      about: song.about ?? '',
      transcribedBy: song.transcribedBy ?? melody.ownerName ?? '',
      lyrycs: '',
      links: [],
    };
  }
  const { timeSignature, bpm } = readMelody(melody);
  return {
    ...versionFields,
    name: melody.title,
    type: SongTypes.Other,
    timeSignature,
    bpm,
    labels: [],
    about: '',
    transcribedBy: melody.ownerName ?? '',
    lyrycs: '',
    links: [],
  };
};

// One melody a user sent in (/admin/melody/:id): who added it, play, edit, approve into the catalog or reject
export const ReviewMelody = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const { t } = useTranslation('translation');

  const [melody, setMelody] = useState<AdminMelody | null>(null);
  const [loadError, setLoadError] = useState<string>();
  const [form, setForm] = useState<CatalogForm | null>(null);
  const [comment, setComment] = useState('');
  const [removeFromCatalog, setRemoveFromCatalog] = useState(false);
  const [abcTitle, setAbcTitle] = useState('');
  const [abcText, setAbcText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  // Catalog songs to pick from when approving as a version
  const [catalog, setCatalog] = useState<Song[]>([]);

  const load = async () => {
    try {
      const loaded = await adminMelodiesApi.get(id);
      let song: Song | null = null;
      if (loaded.catalogSongId) {
        song = await songApi.getSongData(loaded.catalogSongId).catch(() => null);
      }
      setMelody(loaded);
      setForm(initialForm(loaded, song));
      setComment(loaded.reviewComment ?? '');
      setAbcTitle(loaded.title);
      setAbcText(loaded.abc ?? '');
    } catch (error: any) {
      console.log(error);
      setLoadError(`Could not load the melody: ${describeAdminError(error)}`);
    }
  };

  useEffect(() => {
    songApi
      .getSongList()
      .then((songs) => setCatalog([...songs].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const abcCheck = useMemo(() => {
    if (melody?.format === 'roll') return null;
    try {
      abcToMidi(abcText);
      return null;
    } catch (error: any) {
      return error?.message || 'Cannot read this ABC';
    }
  }, [abcText, melody?.format]);

  // The bagpipes that can play the saved melody, from its notes
  const bagpipesToPlay = useMemo(
    () =>
      melody ? findBagpipesForMelody({ format: melody.format, abc: melody.abc, roll: melody.roll }, melody.title) : [],
    [melody]
  );

  if (loadError) return <p>{loadError}</p>;
  if (!melody || !form) return <p>Loading...</p>;

  const status = reviewStatusOf(melody);
  const abcChanged = melody.format !== 'roll' && (abcTitle.trim() !== melody.title || abcText !== (melody.abc ?? ''));

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    setMessage(undefined);
    try {
      await action();
      setMessage(done);
    } catch (error) {
      console.log(error);
      setMessage(describeAdminError(error));
      // The request may have gone through even though no answer came back: show the melody as it is now
      if (!(error as any)?.response) {
        adminMelodiesApi
          .get(id)
          .then(setMelody)
          .catch(() => undefined);
      }
    } finally {
      setBusy(false);
    }
  };

  const onSaveAbc = () =>
    run(async () => {
      setMelody(await adminMelodiesApi.update(melody.id, { title: abcTitle.trim(), format: 'abc', abc: abcText }));
    }, 'Melody saved');

  const onApprove = () => {
    if (!bagpipesToPlay.length) {
      setMessage('No bagpipe can play all the notes of this melody');
      return;
    }
    if (form.mode === 'version' && !form.versionOf) {
      setMessage('Choose the song this is a version of');
      return;
    }
    const links = cleanLinks(form.links);
    if (typeof links === 'string') {
      setMessage(`Not a valid web link: ${links}`);
      return;
    }
    run(
      async () => {
        const { bpm, mode, versionOf, versionLabel, versionAuthor, versionLevel, links: _links, ...fields } = form;
        const { melody: approved } = await adminMelodiesApi.approve(
          melody.id,
          mode === 'version'
            ? {
                versionOf,
                label: versionLabel.trim(),
                author: versionAuthor.trim() || undefined,
                level: versionLevel || undefined,
                timeSignature: fields.timeSignature,
                originalTempo: Math.round(bpm * 2),
                transcribedBy: fields.transcribedBy?.trim() || undefined,
                links,
                bagpipesToPlay,
                comment: comment.trim() || undefined,
              }
            : {
                ...fields,
                lyrycs: fields.lyrycs.trim() || undefined,
                links,
                bagpipesToPlay,
                originalTempo: Math.round(bpm * 2),
                comment: comment.trim() || undefined,
              }
        );
        setMelody(approved);
        window.dispatchEvent(new Event(REVIEW_CHANGED_EVENT));
      },
      form.mode === 'version'
        ? 'Approved as a version of the song'
        : melody.catalogSongId && !melody.catalogVersionId
          ? 'Catalog song updated'
          : 'Approved and added to the catalog'
    );
  };

  // Correct the author's details without deciding yet
  const onSaveInfo = () => {
    const links = cleanLinks(form.links);
    if (typeof links === 'string') {
      setMessage(`Not a valid web link: ${links}`);
      return;
    }
    run(async () => {
      setMelody(
        await adminMelodiesApi.updateInfo(melody.id, {
          type: form.type,
          about: form.about?.trim() || undefined,
          lyrics: form.lyrycs.trim() || undefined,
          transcribedBy: form.transcribedBy?.trim() || undefined,
          links,
        })
      );
    }, 'Details saved');
  };

  const onReject = () => {
    if (removeFromCatalog && !window.confirm('Remove this song from the catalog?')) return;
    run(async () => {
      const { melody: rejected } = await adminMelodiesApi.reject(melody.id, {
        comment: comment.trim() || undefined,
        removeFromCatalog,
      });
      setMelody(rejected);
      window.dispatchEvent(new Event(REVIEW_CHANGED_EVENT));
      setRemoveFromCatalog(false);
    }, 'Rejected');
  };

  const setField = <K extends keyof CatalogForm>(key: K, value: CatalogForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  return (
    <Page>
      <BackLink
        to={status === 'approved' || status === 'rejected' ? `${routes.adminReview}/${status}` : routes.adminReview}
      >
        ← Back to the list
      </BackLink>
      <h1>
        {melody.title} <ReviewBadge status={status} />
      </h1>

      <Section>
        <Owner>
          {melody.ownerPicture && <Avatar src={melody.ownerPicture} alt="" referrerPolicy="no-referrer" />}
          <div>
            <strong>Added by {melody.ownerName ?? 'unknown user'}</strong>
            {melody.ownerEmail && <Muted>{melody.ownerEmail}</Muted>}
          </div>
        </Owner>
        <Facts>
          <li>Format: {melody.format === 'roll' ? 'drawn in the editor' : 'ABC notation'}</li>
          <li>Created: {formatDate(melody.createdAt)}</li>
          {melody.submittedAt && <li>Sent for review: {formatDate(melody.submittedAt)}</li>}
          {melody.reviewedAt && (
            <li>
              {status === 'approved' ? 'Approved' : 'Reviewed'}: {formatDate(melody.reviewedAt)}
              {melody.reviewedByName && ` by ${melody.reviewedByName}`}
            </li>
          )}
          {melody.lastEditedBy && melody.lastEditedBy !== melody.ownerId && (
            <li>Last edited by {melody.lastEditedByName ?? 'an admin'}</li>
          )}
          <li>
            {melody.info && describeInfo(melody.info)
              ? `The author added: ${describeInfo(melody.info)} (in the form below)`
              : 'The author added no description or links'}
          </li>
          {melody.catalogSongId && (
            <li>
              In the catalog{melody.catalogVersionId ? ' as a version' : ''}:{' '}
              <Link to={`${routes.adminSong}/${melody.catalogSongId}`}>edit catalog song</Link>
            </li>
          )}
        </Facts>
        <Row>
          <a href={`${routes.app}/${routes.melody}/${melody.id}`} target="_blank" rel="noopener noreferrer">
            ▶ Play
          </a>
          {melody.format === 'roll' && (
            <button onClick={() => history.push(`${routes.melodyEditor}/${melody.id}?admin=1`)}>
              Edit in the editor
            </button>
          )}
        </Row>
      </Section>

      {melody.format !== 'roll' && (
        <Section>
          <h2>Edit</h2>
          <Field>
            <span>Title</span>
            <input value={abcTitle} maxLength={200} onChange={(e) => setAbcTitle(e.target.value)} />
          </Field>
          <Field>
            <span>ABC notation</span>
            <textarea rows={10} value={abcText} onChange={(e) => setAbcText(e.target.value)} />
          </Field>
          {abcCheck && <ErrorText>{abcCheck}</ErrorText>}
          <button disabled={busy || !abcChanged || !!abcCheck || !abcTitle.trim()} onClick={onSaveAbc}>
            Save melody
          </button>
        </Section>
      )}

      <Section>
        <h2>{melody.catalogSongId ? 'Catalog song' : 'Add to the catalog'}</h2>
        <Checks>
          <label>
            <input type="radio" checked={form.mode === 'song'} onChange={() => setField('mode', 'song')} /> As a new
            song
          </label>
          <label>
            <input type="radio" checked={form.mode === 'version'} onChange={() => setField('mode', 'version')} /> As a
            version of a song in the catalog
          </label>
        </Checks>
        {form.mode === 'version' && (
          <>
            <Field>
              <span>Version of</span>
              <select value={form.versionOf} onChange={(e) => setField('versionOf', e.target.value)}>
                <option value="">Choose a song…</option>
                {catalog
                  .filter((song) => song._id)
                  .map((song) => (
                    <option key={song._id} value={song._id}>
                      {song.name} ({song.type})
                    </option>
                  ))}
              </select>
            </Field>
            <Field>
              <span>For bagpipes (found from the notes; change later in Bagpipes &amp; versions)</span>
              {bagpipesToPlay.length ? (
                <BagpipeList>
                  {bagpipesToPlay.map((type) => (
                    <li key={type}>{t(`dudas.${getTranslationKeyByBagpipeType(type)}`)}</li>
                  ))}
                </BagpipeList>
              ) : (
                <ErrorText>No bagpipe can play all the notes of this melody.</ErrorText>
              )}
            </Field>
            <Field>
              <span>Version name</span>
              <input
                value={form.versionLabel}
                maxLength={100}
                onChange={(e) => setField('versionLabel', e.target.value)}
              />
            </Field>
            <Field>
              <span>Author (bagpiper)</span>
              <input
                value={form.versionAuthor}
                maxLength={200}
                onChange={(e) => setField('versionAuthor', e.target.value)}
              />
            </Field>
            <Field>
              <span>Level</span>
              <select value={form.versionLevel} onChange={(e) => setField('versionLevel', e.target.value)}>
                <option value="">Not set</option>
                {versionLevels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
        {form.mode === 'song' && (
          <>
            <Field>
              <span>Name</span>
              <input value={form.name} maxLength={200} onChange={(e) => setField('name', e.target.value)} />
            </Field>
            <Field>
              <span>Type</span>
              <select value={form.type} onChange={(e) => setField('type', e.target.value)}>
                {Object.values(SongTypes).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>
            <Field>
              <span>Bagpipes to play (found from the notes)</span>
              {bagpipesToPlay.length ? (
                <BagpipeList>
                  {bagpipesToPlay.map((type) => (
                    <li key={type}>{t(`dudas.${getTranslationKeyByBagpipeType(type)}`)}</li>
                  ))}
                </BagpipeList>
              ) : (
                <ErrorText>No bagpipe can play all the notes of this melody.</ErrorText>
              )}
            </Field>
          </>
        )}
        <Field>
          <span>Time signature</span>
          <select value={form.timeSignature} onChange={(e) => setField('timeSignature', e.target.value)}>
            {Array.from(new Set([form.timeSignature, ...TIME_SIGNATURES])).map((meter) => (
              <option key={meter} value={meter}>
                {meter}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          <span>Tempo (BPM)</span>
          <BpmInput min={20} max={400} value={form.bpm} onChange={(bpm) => setField('bpm', bpm)} />
        </Field>
        {form.mode === 'song' && (
          <Field>
            <span>Labels</span>
            <Checks>
              {Object.values(SongTags).map((label) => (
                <label key={label}>
                  <input
                    type="checkbox"
                    checked={form.labels.includes(label)}
                    onChange={() => setField('labels', toggle(form.labels, label))}
                  />
                  {label}
                </label>
              ))}
            </Checks>
          </Field>
        )}
        <Field>
          <span>Transcribed by</span>
          <input
            value={form.transcribedBy}
            maxLength={200}
            onChange={(e) => setField('transcribedBy', e.target.value)}
          />
        </Field>
        {form.mode === 'song' && (
          <>
            <Field>
              <span>About</span>
              <textarea rows={5} value={form.about} onChange={(e) => setField('about', e.target.value)} />
            </Field>
            <Field>
              <span>Lyrics</span>
              <textarea rows={6} value={form.lyrycs} onChange={(e) => setField('lyrycs', e.target.value)} />
            </Field>
          </>
        )}
        <LinksEditor
          key={`${melody.id}-${melody.updatedAt}`}
          links={form.links.map((link) => ({ ...link })) as any}
          updateLinks={(links) => setField('links', copyLinks(links))}
        />
        {form.links.some((link) => !isEmptyLink(link) && !cleanUrl(link.url)) && (
          <ErrorText>A link is not a valid web address (only http and https links to public sites).</ErrorText>
        )}
        <Row>
          <button disabled={busy} onClick={onSaveInfo}>
            Save details without approving
          </button>
        </Row>
        <Muted>
          {form.mode === 'song'
            ? 'Type, about, lyrics, transcribed by and links go into the catalog song when you approve.'
            : 'Transcribed by and links go into the version when you approve.'}
        </Muted>
      </Section>

      <Section>
        <h2>Decision</h2>
        <Field>
          <span>Comment to the author (optional)</span>
          <textarea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        {melody.catalogSongId && (
          <label>
            <input
              type="checkbox"
              checked={removeFromCatalog}
              onChange={(e) => setRemoveFromCatalog(e.target.checked)}
            />{' '}
            {melody.catalogVersionId
              ? 'When rejecting, also remove this version from its song'
              : 'When rejecting, also remove the song from the catalog'}
          </label>
        )}
        {status === 'draft' && <ErrorText>The author took this melody back, so it can't be reviewed now.</ErrorText>}
        <Row>
          <ApproveButton disabled={busy || status === 'draft' || abcChanged} onClick={onApprove}>
            {form.mode === 'version'
              ? melody.catalogVersionId
                ? 'Approve and update the version'
                : 'Approve as a version'
              : melody.catalogSongId && !melody.catalogVersionId
                ? 'Approve and update the catalog song'
                : 'Approve and add to the catalog'}
          </ApproveButton>
          <RejectButton disabled={busy || status === 'draft'} onClick={onReject}>
            Reject
          </RejectButton>
        </Row>
        {abcChanged && <Muted>Save your edits to the melody first.</Muted>}
        {message && <Message>{message}</Message>}
      </Section>
    </Page>
  );
};

const Page = styled.div`
  width: 100%;
  max-width: 720px;
  margin-bottom: 40px;

  h1 {
    font-size: 24px;
  }

  h2 {
    font-size: 18px;
    margin: 0 0 12px;
  }
`;

const BackLink = styled(Link)`
  color: #009879;
`;

const Section = styled.section`
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  padding: 16px;
  margin-bottom: 16px;
`;

const Owner = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Avatar = styled.img`
  width: 40px;
  height: 40px;
  border-radius: 50%;
`;

const Muted = styled.small`
  display: block;
  color: #777;
`;

const Facts = styled.ul`
  margin: 12px 0;
  padding-left: 18px;
  line-height: 1.6;
`;

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
`;

const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;

  > span {
    font-size: 13px;
    color: #666;
  }

  input:not([type='checkbox']),
  select,
  textarea {
    font-size: 16px;
    padding: 6px 8px;
    border: 1px solid #ccc;
    border-radius: 4px;
  }

  textarea {
    font-family: 'Roboto Mono', Menlo, Consolas, monospace;
  }
`;

const Checks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;

  label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
`;

const ErrorText = styled.p`
  color: #c62828;
`;

const Message = styled.p`
  font-weight: bold;
`;

const ApproveButton = styled.button`
  padding: 8px 14px;
  background: #2e7d32;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;

  &:disabled {
    background: #bbb;
    cursor: default;
  }
`;

const RejectButton = styled(ApproveButton)`
  background: #c62828;
`;

const BagpipeList = styled.ul`
  margin: 0;
  padding-left: 18px;
`;
