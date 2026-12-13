import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { Link, useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button as MuiButton, CircularProgress, TextField, Typography } from '@material-ui/core';
import { Navbar } from '../global/Navbar';
import { ShareButton } from '../ShareButton';
import { Button } from '../global/Button';
import { store } from '../../context';
import { routes } from '../../router/routes';
import { mainColors } from '../../utils/theme';
import { mediaQueries } from '../../constants/style';
import { abcToMidi } from '../../utils/midiUtils';
import {
  DEFAULT_MIDI_TONIC,
  MidiFileError,
  MidiFileMelody,
  midiFileToMelody,
} from '../../utils/midiUtils/midiFileToMelody';
import { pitchClassOf } from '../MusicSheets/mode';
import { SharpNotes } from '../../interfaces';
import { getTranslationKeyByBagpipeType } from '../../interfaces/enumUtils';
import { getMelodyError, melodiesApi, reviewStatusOf, UserMelody } from '../../api/melodies';
import { ReviewBadge } from './ReviewBadge';

const EXAMPLE_ABC = `X:1
T:My first tune
M:3/4
L:1/8
Q:1/4=100
K:Am
E2 A2 B2 | c4 B2 | A2 G2 F2 | E6 |
E2 A2 B2 | c4 d2 | e2 d2 c2 | B6 |
c2 B2 A2 | G4 F2 | E2 F2 G2 | A6 |]`;

const MAX_TITLE_LENGTH = 200;

// Same list as the melody editor's key picker, starting from A
const KEY_NOTES: SharpNotes[] = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];

type Parsed = { title: string; error?: undefined } | { error: string; title?: undefined };

// Runs the same conversion the player uses, so a melody that saves also plays
const parseAbc = (abc: string): Parsed | null => {
  if (!abc.trim()) return null;
  try {
    return { title: abcToMidi(abc).song.name };
  } catch (error: any) {
    return { error: error?.message || 'Invalid ABC notation' };
  }
};

export const MyMelodies = () => {
  const { t } = useTranslation('translation');
  const history = useHistory();
  const {
    state: { userData, bagpipeType },
  } = useContext(store);
  const isLoggedIn = !!userData?._id;

  const [melodies, setMelodies] = useState<UserMelody[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [abc, setAbc] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const editorRef = useRef<HTMLDivElement>(null);

  const [midiFile, setMidiFile] = useState<{ name: string; buffer: ArrayBuffer } | null>(null);
  const [midiTonic, setMidiTonic] = useState(DEFAULT_MIDI_TONIC);
  const [midiTitle, setMidiTitle] = useState('');
  const [midiSaveError, setMidiSaveError] = useState<string>();
  const [isSavingMidi, setIsSavingMidi] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) return;
    melodiesApi
      .getMyMelodies()
      .then(setMelodies)
      .catch((error) => {
        console.log(error);
        setLoadError(true);
      });
  }, [isLoggedIn]);

  const parsed = useMemo(() => parseAbc(abc), [abc]);
  const finalTitle = (title.trim() || parsed?.title || '').slice(0, MAX_TITLE_LENGTH);
  const canSave = !!parsed?.title && !!finalTitle && !isSaving;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAbc('');
    setSaveError(undefined);
  };

  const onSave = async () => {
    if (!canSave) return;
    setIsSaving(true);
    setSaveError(undefined);
    try {
      const input = { title: finalTitle, abc };
      if (editingId) {
        const updated = await melodiesApi.updateMelody(editingId, input);
        setMelodies((list) => (list ?? []).map((melody) => (melody.id === updated.id ? updated : melody)));
      } else {
        const added = await melodiesApi.addMelody(input);
        setMelodies((list) => [added, ...(list ?? [])]);
      }
      resetForm();
    } catch (error) {
      console.log(error);
      setSaveError(getMelodyError(error) || t('melodies.saveError') || undefined);
    } finally {
      setIsSaving(false);
    }
  };

  const onEdit = (melody: UserMelody) => {
    setEditingId(melody.id);
    setTitle(melody.title);
    setAbc(melody.abc ?? '');
    setSaveError(undefined);
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const onDelete = async (melody: UserMelody) => {
    if (!window.confirm(t('melodies.confirmDelete', { title: melody.title }) ?? '')) return;
    try {
      await melodiesApi.removeMelody(melody.id);
      setMelodies((list) => (list ?? []).filter((item) => item.id !== melody.id));
      if (editingId === melody.id) resetForm();
    } catch (error) {
      console.log(error);
      window.alert(t('melodies.deleteError') ?? '');
    }
  };

  const replaceMelody = (updated: UserMelody) =>
    setMelodies((list) => (list ?? []).map((melody) => (melody.id === updated.id ? updated : melody)));

  const onSubmitForReview = async (melody: UserMelody) => {
    if (!window.confirm(t('melodyEditor.confirmSubmit') ?? '')) return;
    try {
      replaceMelody(await melodiesApi.submitMelody(melody.id));
    } catch (error) {
      console.log(error);
      window.alert(getMelodyError(error) || t('melodyEditor.submitError') || '');
    }
  };

  const onWithdraw = async (melody: UserMelody) => {
    try {
      replaceMelody(await melodiesApi.withdrawMelody(melody.id));
    } catch (error) {
      console.log(error);
      window.alert(getMelodyError(error) || t('melodies.withdrawError') || '');
    }
  };

  const onPaste = async () => {
    setSaveError(undefined);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setSaveError(t('melodies.clipboardEmpty') || undefined);
        return;
      }
      setAbc(text);
    } catch (error) {
      console.log(error);
      setSaveError(t('melodies.pasteError') || undefined);
    }
  };

  const resetMidi = () => {
    setMidiFile(null);
    setMidiTitle('');
    setMidiSaveError(undefined);
  };

  // Converted again whenever the key changes: the notes are moved from that key to A and checked for every bagpipe
  const midiConversion = useMemo((): { melody: MidiFileMelody; error?: undefined } | { error: string; melody?: undefined } | null => {
    if (!midiFile) return null;
    try {
      return { melody: midiFileToMelody(midiFile.buffer, midiFile.name, bagpipeType, midiTonic) };
    } catch (error: any) {
      const code = error instanceof MidiFileError ? error.code : 'unreadable';
      return {
        error:
          code === 'noBagpipe'
            ? t('melodies.midiNoBagpipe') || error.message
            : code === 'tooLarge'
              ? t('melodies.midiTooLarge') || error.message
              : `${t('melodies.midiInvalid')}: ${error?.message}`,
      };
    }
  }, [midiFile, midiTonic, bagpipeType, t]);
  const midiMelody = midiConversion?.melody;

  const onMidiFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be picked again after a fix
    event.target.value = '';
    if (!file) return;
    resetMidi();
    const buffer = await file.arrayBuffer();
    setMidiFile({ name: file.name, buffer });
    try {
      // The title doesn't depend on the key
      setMidiTitle(midiFileToMelody(buffer, file.name, bagpipeType).title);
    } catch (error) {
      setMidiTitle(file.name.replace(/\.(mid|midi)$/i, ''));
    }
  };

  const finalMidiTitle = midiTitle.trim().slice(0, MAX_TITLE_LENGTH);

  const onSaveMidi = async () => {
    if (!midiMelody || !finalMidiTitle || isSavingMidi) return;
    setIsSavingMidi(true);
    setMidiSaveError(undefined);
    try {
      const added = await melodiesApi.addMelody({ title: finalMidiTitle, format: 'roll', roll: midiMelody.roll });
      setMelodies((list) => [added, ...(list ?? [])]);
      resetMidi();
    } catch (error) {
      console.log(error);
      setMidiSaveError(getMelodyError(error) || t('melodies.saveError') || undefined);
    } finally {
      setIsSavingMidi(false);
    }
  };

  const onTry = () => {
    if (parsed?.title) {
      // Close the phone keyboard first, otherwise the player measures the shrunken window and cuts the bagpipe.
      (document.activeElement as HTMLElement | null)?.blur?.();
      history.push(`${routes.app}/${routes.abc}?abc=${encodeURIComponent(abc)}`);
    }
  };

  return (
    <Container>
      <Navbar />
      <Content>
        <Title variant="h4">{t('melodies.title')}</Title>
        <Subtitle>{t('melodies.createSubtitle')}</Subtitle>
        <CreateCard>
          <Button type="big" onClick={() => history.push(routes.melodyEditor)}>
            {t('melodies.create')}
          </Button>
          <Hint>{t('melodies.createHint')}</Hint>
        </CreateCard>

        {!isLoggedIn ? (
          <Card>
            <Typography>{t('melodies.loginRequired')}</Typography>
            <Actions>
              <Button type="big" onClick={() => history.push(routes.login)}>
                {t('login.login')}
              </Button>
            </Actions>
          </Card>
        ) : (
          <>
            <>
              <SectionTitle variant="h5">{t('melodies.saved')}</SectionTitle>
              {loadError ? (
                <ErrorText>{t('melodies.loadError')}</ErrorText>
              ) : !melodies ? (
                <CircularProgress />
              ) : !melodies.length ? (
                <Typography>{t('melodies.noMelodies')}</Typography>
              ) : (
                <List>
                  {melodies.map((melody) => {
                    const status = reviewStatusOf(melody);
                    return (
                      <Item key={melody.id}>
                        <ItemTitle to={`${routes.app}/${routes.melody}/${melody.id}`}>{melody.title}</ItemTitle>
                        <ReviewBadge status={status} />
                        <ItemDate>{new Date(melody.updatedAt).toLocaleDateString()}</ItemDate>
                        <ItemActions>
                          {(status === 'draft' || status === 'rejected') && (
                            <MuiButton size="small" color="primary" onClick={() => onSubmitForReview(melody)}>
                              {t('melodyEditor.submit')}
                            </MuiButton>
                          )}
                          {status === 'pending' && (
                            <MuiButton size="small" onClick={() => onWithdraw(melody)}>
                              {t('melodies.withdraw')}
                            </MuiButton>
                          )}
                          <ShareButton
                            url={`${window.location.origin}${routes.app}/${routes.melody}/${melody.id}`}
                            title={melody.title}
                          />
                          <MuiButton
                            size="small"
                            onClick={() =>
                              melody.format === 'roll'
                                ? history.push(`${routes.melodyEditor}/${melody.id}`)
                                : onEdit(melody)
                            }
                          >
                            {t('melodies.edit')}
                          </MuiButton>
                          <MuiButton size="small" onClick={() => onDelete(melody)}>
                            {t('melodies.delete')}
                          </MuiButton>
                        </ItemActions>
                        {status === 'rejected' && melody.reviewComment && (
                          <ReviewComment>
                            {t('melodies.reviewComment')}: {melody.reviewComment}
                          </ReviewComment>
                        )}
                      </Item>
                    );
                  })}
                </List>
              )}
            </>

            <Card ref={editorRef}>
              <SectionTitle variant="h6">{t('melodies.abcSection')}</SectionTitle>
              <Hint>
                {t('melodies.subtitle')}{' '}
                <a href="https://abcnotation.com/learn" target="_blank" rel="noreferrer">
                  {t('melodies.learnAbc')}
                </a>
              </Hint>
              <TextField
                label={t('melodies.nameLabel')}
                value={title}
                placeholder={parsed?.title}
                onChange={(e) => setTitle(e.target.value)}
                inputProps={{ maxLength: MAX_TITLE_LENGTH }}
                InputLabelProps={{ shrink: true }}
                fullWidth
                margin="normal"
              />
              <AbcField
                label={t('melodies.abcLabel')}
                value={abc}
                onChange={(e) => setAbc(e.target.value)}
                placeholder={EXAMPLE_ABC}
                multiline
                minRows={10}
                maxRows={24}
                fullWidth
                margin="normal"
                variant="outlined"
                InputLabelProps={{ shrink: true }}
                error={!!parsed?.error}
                helperText={
                  parsed?.error
                    ? `${t('melodies.invalid')}: ${parsed.error}`
                    : parsed?.title
                      ? t('melodies.valid')
                      : t('melodies.empty')
                }
              />
              {saveError && <ErrorText>{saveError}</ErrorText>}
              <Actions>
                <Button onClick={onSave} disabled={!canSave}>
                  {isSaving ? <CircularProgress size={16} /> : editingId ? t('melodies.update') : t('melodies.save')}
                </Button>
                {!!navigator.clipboard?.readText && (
                  <MuiButton variant="outlined" onClick={onPaste}>
                    {t('melodies.paste')}
                  </MuiButton>
                )}
                <MuiButton variant="outlined" onClick={onTry} disabled={!parsed?.title}>
                  {t('melodies.tryIt')}
                </MuiButton>
                {editingId ? (
                  <MuiButton onClick={resetForm}>{t('melodies.cancelEdit')}</MuiButton>
                ) : (
                  !abc && <MuiButton onClick={() => setAbc(EXAMPLE_ABC)}>{t('melodies.example')}</MuiButton>
                )}
              </Actions>
              <Hint>{t('melodies.privacy')}</Hint>
            </Card>

            <Card>
              <SectionTitle variant="h6">{t('melodies.midiSection')}</SectionTitle>
              <Hint>{t('melodies.midiHint')}</Hint>
              <Actions>
                <MuiButton variant="outlined" component="label">
                  {t('melodies.midiChoose')}
                  <input type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden onChange={onMidiFile} />
                </MuiButton>
                {midiFile && <FileName>{midiFile.name}</FileName>}
              </Actions>
              {midiFile && (
                <>
                  <KeyField>
                    <label htmlFor="midi-key">{t('melodies.midiKey')}</label>
                    <select id="midi-key" value={midiTonic} onChange={(e) => setMidiTonic(Number(e.target.value))}>
                      {KEY_NOTES.map((note) => (
                        <option key={note} value={pitchClassOf(note)}>
                          {note}
                        </option>
                      ))}
                    </select>
                  </KeyField>
                  <Hint>{t('melodies.midiKeyHint')}</Hint>
                  {midiMelody && (
                    <>
                      <Hint>
                        {t('melodies.midiBagpipes')}:{' '}
                        {midiMelody.bagpipes
                          .map((type) => t(`dudas.${getTranslationKeyByBagpipeType(type)}`))
                          .join(', ')}
                      </Hint>
                      {midiMelody.warnings.map((warning) => (
                        <Hint key={warning}>{warning}</Hint>
                      ))}
                    </>
                  )}
                  <TextField
                    label={t('melodies.nameLabel')}
                    value={midiTitle}
                    onChange={(e) => setMidiTitle(e.target.value)}
                    inputProps={{ maxLength: MAX_TITLE_LENGTH }}
                    InputLabelProps={{ shrink: true }}
                    error={!finalMidiTitle}
                    fullWidth
                    margin="normal"
                  />
                </>
              )}
              {(midiConversion?.error || midiSaveError) && (
                <ErrorText>{midiConversion?.error || midiSaveError}</ErrorText>
              )}
              {midiFile && (
                <Actions>
                  <Button onClick={onSaveMidi} disabled={!midiMelody || !finalMidiTitle || isSavingMidi}>
                    {isSavingMidi ? <CircularProgress size={16} /> : t('melodies.save')}
                  </Button>
                  <MuiButton onClick={resetMidi}>{t('melodies.cancelEdit')}</MuiButton>
                </Actions>
              )}
            </Card>
          </>
        )}
      </Content>
    </Container>
  );
};

const Container = styled.div`
  min-height: 100vh;
  padding-top: 70px;
  background-color: ${mainColors.lightestGrey};
`;

const Content = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem 1.5rem;

  @media (max-width: ${mediaQueries.mobile}) {
    padding: 1rem;
  }
`;

const Title = styled(Typography)`
  color: ${mainColors.darkerGray};
  font-weight: 700 !important;
`;

const Subtitle = styled(Typography)`
  color: ${mainColors.darkerGray};
  margin: 0.5rem 0 1.5rem !important;

  a {
    color: ${mainColors.orange};
  }
`;

const Card = styled.div`
  margin-top: 2rem;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  padding: 1rem 1.5rem 1.5rem;

  @media (max-width: ${mediaQueries.mobile}) {
    padding: 0.5rem 1rem 1rem;
  }
`;

const CreateCard = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1rem;
  margin-bottom: 1.5rem;

  button {
    margin-left: 0;
  }

  p {
    margin-top: 0 !important;
    flex: 1 1 14rem;
  }
`;

const AbcField = styled(TextField)`
  textarea {
    font-family: 'Roboto Mono', Menlo, Consolas, monospace;
    /* iOS Safari zooms the page into any input under 16px and keeps the zoom on later screens */
    font-size: 16px;
  }
`;

const KeyField = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  font-family: 'Roboto', sans-serif;
  color: ${mainColors.darkerGray};

  select {
    /* iOS Safari zooms into inputs under 16px */
    font-size: 16px;
    padding: 0.25rem 0.5rem;
  }
`;

const FileName = styled.span`
  font-family: 'Roboto', sans-serif;
  color: ${mainColors.darkerGray};
  overflow-wrap: anywhere;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
`;

const Hint = styled(Typography).attrs({ variant: 'body2' })`
  color: ${mainColors.darkerGray};
  margin-top: 1rem !important;

  a {
    color: ${mainColors.orange};
  }
`;

const ErrorText = styled(Typography)`
  color: #c62828;
  margin-top: 0.5rem !important;
`;

const SectionTitle = styled(Typography)`
  color: ${mainColors.darkerGray};
  margin-bottom: 0.5rem !important;
`;

const List = styled.ul`
  list-style: none;
  margin: 0 0 2rem;
  padding: 0;
`;

const Item = styled.li`
  font-family: 'Roboto', sans-serif;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid ${mainColors.lightGrey};
`;

const ItemTitle = styled(Link)`
  flex: 1 1 12rem;
  color: ${mainColors.darkerGray};
  font-weight: 500;
  text-decoration: none;
  overflow-wrap: anywhere;

  &:hover {
    color: ${mainColors.orange};
  }
`;

const ItemDate = styled.span`
  font-size: 12px;
  color: ${mainColors.midGrey};
`;

const ItemActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
`;

const ReviewComment = styled.p`
  flex: 1 1 100%;
  margin: 0.25rem 0 0;
  font-size: 13px;
  color: #c62828;
  overflow-wrap: anywhere;
`;
