import React, { useState } from 'react';
import styled from 'styled-components';
import { TextField, Typography } from '@material-ui/core';
import { useTranslation } from 'react-i18next';
import { Button } from '../global/Button';
import { isValidEmail, questionsApi } from '../../api/questions';
import { mainColors } from '../../utils/theme';

interface Props {
  color?: string;
  // Hero: a white card on the landing page's hero image, with a title. Plain: for a dialog.
  variant?: 'hero' | 'plain';
  onSent?: () => void;
}

type Status = 'idle' | 'sending' | 'sent' | 'error' | 'tooMany';

// "Ask me a question": the message goes to the owner's Telegram. The email is optional:
// leave it to get an answer, skip it to just report a bug or say thanks.
export const QuestionForm = ({ color = mainColors.orange, variant = 'plain', onSent }: Props) => {
  const { t, i18n } = useTranslation('translation');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [sentTo, setSentTo] = useState('');
  // The hero shows only a button until the visitor opens the form
  const [isOpen, setIsOpen] = useState(variant !== 'hero');

  const trimmedEmail = email.trim();
  const emailError = trimmedEmail !== '' && !isValidEmail(trimmedEmail);

  const submit = async (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!message.trim() || emailError || status === 'sending') {
      setEmailTouched(true);
      return;
    }
    setStatus('sending');
    try {
      await questionsApi.send({
        message: message.trim(),
        name: name.trim() || undefined,
        email: trimmedEmail || undefined,
        language: i18n.language,
        page: window.location.pathname,
        website,
      });
      setSentTo(trimmedEmail);
      setMessage('');
      setStatus('sent');
      onSent?.();
    } catch (error: any) {
      setStatus(error?.response?.status === 429 ? 'tooMany' : 'error');
    }
  };

  if (!isOpen) {
    return (
      <OpenButton type="button" onClick={() => setIsOpen(true)} aria-expanded={false}>
        {t('feedback.ask')}
      </OpenButton>
    );
  }

  const closeButton = variant === 'hero' && (
    <button type="button" className="close" aria-label={t('feedback.close') as string} onClick={() => setIsOpen(false)}>
      ×
    </button>
  );

  if (status === 'sent') {
    return (
      <Card className={variant}>
        {closeButton}
        <Typography className="sent">
          {sentTo ? t('feedback.sentWithEmail', { email: sentTo }) : t('feedback.sent')}
        </Typography>
        <Button color={color} onClick={() => setStatus('idle')}>
          {t('feedback.sendAnother')}
        </Button>
      </Card>
    );
  }

  return (
    <Card className={variant} as="form" onSubmit={submit} noValidate>
      {closeButton}
      {variant === 'hero' && (
        <>
          <Typography variant="h3" className="title">
            {t('feedback.ask')}
          </Typography>
          <Typography className="hint">{t('feedback.askHint')}</Typography>
        </>
      )}
      <TextField
        fullWidth
        multiline
        minRows={3}
        autoFocus={variant === 'hero'}
        maxRows={10}
        variant="outlined"
        size="small"
        id={`question-${variant}-message`}
        label={t('feedback.message')}
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, 3000))}
      />
      <>
        <div className="row">
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            id={`question-${variant}-name`}
            label={t('feedback.nameOptional')}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 100))}
          />
          <TextField
            fullWidth
            variant="outlined"
            size="small"
            type="email"
            id={`question-${variant}-email`}
            label={t('feedback.emailOptional')}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.slice(0, 254))}
            onBlur={() => setEmailTouched(true)}
            error={emailTouched && emailError}
            helperText={emailTouched && emailError ? t('feedback.invalidEmail') : t('feedback.emailHint')}
          />
        </div>
        {/* Hidden from people; bots that fill every field are dropped by the server */}
        <input
          className="website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
        {(status === 'error' || status === 'tooMany') && (
          <Typography className="error">{t(status === 'tooMany' ? 'feedback.tooMany' : 'feedback.error')}</Typography>
        )}
        <Button color={color} disabled={!message.trim() || status === 'sending'} onClick={submit}>
          {status === 'sending' ? t('feedback.sending') : t('feedback.send')}
        </Button>
      </>
    </Card>
  );
};

const Card = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  text-align: left;

  &.hero {
    position: relative;
    max-width: 560px;
    margin: 28px auto 0;
    padding: 20px;
    background: rgba(255, 255, 255, 0.96);
    color: ${mainColors.darkerGray};
    border-radius: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
  }

  .close {
    position: absolute;
    top: 6px;
    right: 10px;
    border: 0;
    background: none;
    font-size: 28px;
    line-height: 1;
    color: ${mainColors.darkerGray};
    cursor: pointer;
    padding: 4px;
  }

  .title {
    font-size: 1.4rem;
    font-weight: 700;
    text-align: center;
  }

  .hint {
    font-size: 0.95rem;
    text-align: center;
    margin-top: -6px;
  }

  .row {
    display: flex;
    gap: 12px;
    width: 100%;
    align-items: flex-start;

    @media (max-width: 600px) {
      flex-direction: column;
    }
  }

  .website {
    position: absolute;
    left: -10000px;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .error {
    color: #c62828;
    font-size: 0.9rem;
  }

  .sent {
    text-align: center;
    font-size: 1.05rem;
  }

  button {
    margin: 0;
  }
`;

// A secondary button under Get Started: outlined, so Get Started stays the main action
const OpenButton = styled.button`
  margin: 20px auto 0;
  padding: 12px 24px;
  font-size: 1.1rem;
  font-weight: 500;
  color: white;
  background: rgba(0, 0, 0, 0.25);
  border: 2px solid white;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;

  &:hover,
  &:focus-visible {
    background: rgba(255, 255, 255, 0.2);
  }
`;
