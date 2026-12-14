import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
} from '@material-ui/core';
import DeleteIcon from '@material-ui/icons/Delete';
import AddIcon from '@material-ui/icons/Add';
import { getMelodyError, MelodyInfo, MelodyLink, melodiesApi, ReviewStatus, UserMelody } from '../../api/melodies';
import { SongTypes } from '../../dataset/songs/interfaces';
import {
  cleanUrl,
  isEmptyLink,
  MAX_ABOUT_LENGTH,
  MAX_LINK_NAME_LENGTH,
  MAX_LINKS,
  MAX_LYRICS_LENGTH,
  MAX_TRANSCRIBED_BY_LENGTH,
  prepareInfo,
} from '../../utils/melodyInfo';

const LINK_TYPES: MelodyLink['type'][] = ['Video', 'Audio', 'Other'];

interface Props {
  open: boolean;
  melodyId: string;
  title: string;
  status: ReviewStatus;
  // Absent: loaded from the owner's list (the editor has no details of its own)
  info?: MelodyInfo;
  // "submit": the details are checked before the melody is sent for review
  mode: 'edit' | 'submit';
  onClose: () => void;
  // The melody as the server has it after saving (and sending)
  onSaved: (melody: UserMelody) => void;
}

const emptyLink = (): MelodyLink => ({ type: 'Video', name: '', url: '' });

// The owner's description of a melody: what it is, lyrics and links. Shown to
// the admin who reviews it and copied into the song list on approval.
export const MelodyInfoDialog = ({ open, melodyId, title, status, info, mode, onClose, onSaved }: Props) => {
  const { t } = useTranslation('translation');
  const fullScreen = useMediaQuery('(max-width: 600px)');
  const [form, setForm] = useState<MelodyInfo | null>(info ? { ...info, links: info.links ?? [] } : null);
  const [badLink, setBadLink] = useState<number>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  // Fresh from the props (or the server) every time it opens
  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setBadLink(undefined);
    if (info) {
      setForm({ ...info, links: info.links ?? [] });
      return;
    }
    setForm(null);
    melodiesApi
      .getMyMelodies()
      .then((melodies) => {
        const own = melodies.find((melody) => melody.id === melodyId);
        setForm({ ...(own?.info ?? {}), links: own?.info?.links ?? [] });
      })
      .catch((loadError) => {
        console.log(loadError);
        setForm({ links: [] });
        setError(t('melodyInfo.loadError') ?? undefined);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, melodyId]);

  const set = <K extends keyof MelodyInfo>(key: K, value: MelodyInfo[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const links = form?.links ?? [];
  const setLink = (index: number, change: Partial<MelodyLink>) => {
    setBadLink(undefined);
    set(
      'links',
      links.map((link, i) => (i === index ? { ...link, ...change } : link))
    );
  };

  const onSave = async () => {
    if (!form || busy) return;
    const prepared = prepareInfo(form);
    if ('badLink' in prepared) {
      setBadLink(prepared.badLink);
      setError(t('melodyInfo.badLink') ?? undefined);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      let saved: UserMelody;
      try {
        saved = await melodiesApi.updateMelodyInfo(melodyId, prepared);
      } catch (infoError: any) {
        // A server without the details route answers a bare 404: sending still works there
        const noRoute = infoError?.response?.status === 404 && !infoError.response.data?.error;
        if (!(noRoute && mode === 'submit')) throw infoError;
        saved = undefined as unknown as UserMelody;
      }
      if (mode === 'submit') {
        saved = await melodiesApi.submitMelody(melodyId);
      }
      onSaved(saved);
      onClose();
    } catch (saveError) {
      console.log(saveError);
      setError(
        getMelodyError(saveError) ||
          (mode === 'submit' ? t('melodyEditor.submitError') : t('melodyInfo.saveError')) ||
          undefined
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      <DialogTitle>{mode === 'submit' ? t('melodyInfo.submitTitle', { title }) : t('melodyInfo.title', { title })}</DialogTitle>
      <DialogContent dividers>
        <Hint>{mode === 'submit' ? t('melodyEditor.confirmSubmit') : t('melodyInfo.hint')}</Hint>
        {mode === 'edit' && (status === 'approved' || status === 'rejected') && (
          <Warning>{t('melodyInfo.backToDraft')}</Warning>
        )}
        {!form ? (
          <CircularProgress />
        ) : (
          <>
            <TextField
              select
              label={t('melodyInfo.type')}
              value={form.type ?? ''}
              onChange={(e) => set('type', e.target.value || undefined)}
              fullWidth
              margin="normal"
              InputLabelProps={{ shrink: true }}
              SelectProps={{ displayEmpty: true }}
            >
              <MenuItem value="">{t('melodyInfo.typeNotSet')}</MenuItem>
              {Object.values(SongTypes).map((type) => (
                <MenuItem key={type} value={type}>
                  {t(`genres.${type}`)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label={t('melodyInfo.about')}
              placeholder={t('melodyInfo.aboutPlaceholder') ?? ''}
              value={form.about ?? ''}
              onChange={(e) => set('about', e.target.value)}
              inputProps={{ maxLength: MAX_ABOUT_LENGTH }}
              InputLabelProps={{ shrink: true }}
              multiline
              minRows={3}
              maxRows={12}
              fullWidth
              margin="normal"
              variant="outlined"
            />
            <TextField
              label={t('melodyInfo.lyrics')}
              value={form.lyrics ?? ''}
              onChange={(e) => set('lyrics', e.target.value)}
              inputProps={{ maxLength: MAX_LYRICS_LENGTH }}
              InputLabelProps={{ shrink: true }}
              multiline
              minRows={3}
              maxRows={16}
              fullWidth
              margin="normal"
              variant="outlined"
            />
            <TextField
              label={t('melodyInfo.transcribedBy')}
              helperText={t('melodyInfo.transcribedByHint')}
              value={form.transcribedBy ?? ''}
              onChange={(e) => set('transcribedBy', e.target.value)}
              inputProps={{ maxLength: MAX_TRANSCRIBED_BY_LENGTH }}
              InputLabelProps={{ shrink: true }}
              fullWidth
              margin="normal"
            />

            <LinksTitle variant="subtitle1">{t('melodyInfo.links')}</LinksTitle>
            <Hint>{t('melodyInfo.linksHint')}</Hint>
            {links.map((link, index) => {
              const invalid = badLink === index || (!!link.url.trim() && !cleanUrl(link.url));
              return (
                <LinkRow key={index}>
                  <TextField
                    select
                    label={t('melodyInfo.linkType')}
                    value={link.type}
                    onChange={(e) => setLink(index, { type: e.target.value as MelodyLink['type'] })}
                    InputLabelProps={{ shrink: true }}
                  >
                    {LINK_TYPES.map((type) => (
                      <MenuItem key={type} value={type}>
                        {t(`melodyInfo.linkTypes.${type}`)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    label={t('melodyInfo.linkUrl')}
                    placeholder="https://www.youtube.com/watch?v=…"
                    value={link.url}
                    onChange={(e) => setLink(index, { url: e.target.value })}
                    error={invalid}
                    helperText={invalid ? t('melodyInfo.badLink') : undefined}
                    inputProps={{ inputMode: 'url', maxLength: 1000 }}
                    InputLabelProps={{ shrink: true }}
                  />
                  <TextField
                    label={t('melodyInfo.linkName')}
                    value={link.name}
                    onChange={(e) => setLink(index, { name: e.target.value })}
                    inputProps={{ maxLength: MAX_LINK_NAME_LENGTH }}
                    InputLabelProps={{ shrink: true }}
                  />
                  <IconButton
                    aria-label={t('melodyInfo.removeLink') ?? ''}
                    onClick={() => set('links', links.filter((_, i) => i !== index))}
                  >
                    <DeleteIcon />
                  </IconButton>
                </LinkRow>
              );
            })}
            {links.filter((link) => !isEmptyLink(link)).length < MAX_LINKS && links.length < MAX_LINKS && (
              <Button startIcon={<AddIcon />} onClick={() => set('links', [...links, emptyLink()])}>
                {t('melodyInfo.addLink')}
              </Button>
            )}
          </>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          {t('melodies.cancelEdit')}
        </Button>
        <Button variant="contained" color="primary" disableElevation onClick={onSave} disabled={!form || busy}>
          {busy ? (
            <CircularProgress size={16} color="inherit" />
          ) : mode === 'submit' ? (
            t('melodyInfo.saveAndSubmit')
          ) : (
            t('melodyInfo.save')
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const Hint = styled(Typography).attrs({ variant: 'body2' })`
  color: #666;
`;

const Warning = styled(Typography).attrs({ variant: 'body2' })`
  color: #e65100;
  margin-top: 8px !important;
`;

const LinksTitle = styled(Typography)`
  margin-top: 16px !important;
`;

const LinkRow = styled.div`
  display: grid;
  grid-template-columns: 110px 1fr 1fr auto;
  gap: 8px;
  align-items: start;
  margin: 12px 0;

  @media (max-width: 600px) {
    grid-template-columns: 1fr auto;
    padding-bottom: 12px;
    border-bottom: 1px solid #eee;

    > :nth-child(2),
    > :nth-child(3) {
      grid-column: 1 / -1;
    }
    > :nth-child(4) {
      grid-row: 1;
      grid-column: 2;
    }
  }
`;

const ErrorText = styled(Typography).attrs({ variant: 'body2' })`
  color: #c62828;
  margin-top: 12px !important;
`;
