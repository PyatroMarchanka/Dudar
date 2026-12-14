import React, { useEffect, useState } from 'react';

interface Props {
  value: number;
  min: number;
  max: number;
  onChange: (bpm: number) => void;
}

const clamp = (bpm: number, min: number, max: number) => Math.min(max, Math.max(min, bpm));

// A BPM field that can be cleared while typing: it keeps the raw text and
// commits only a whole number in range, so an empty field never turns into 0.
export const BpmInput = ({ value, min, max, onChange }: Props) => {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText((current) => (Number(current) === value && current.trim() !== '' ? current : String(value)));
  }, [value]);

  const handleChange = (raw: string) => {
    setText(raw);
    const bpm = Math.round(Number(raw));
    if (raw.trim() !== '' && Number.isFinite(bpm) && bpm >= min && bpm <= max && bpm !== value) onChange(bpm);
  };

  const handleBlur = () => {
    const bpm = Math.round(Number(text));
    const next = text.trim() !== '' && Number.isFinite(bpm) ? clamp(bpm, min, max) : value;
    if (next !== value) onChange(next);
    setText(String(next));
  };

  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={text}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
    />
  );
};
