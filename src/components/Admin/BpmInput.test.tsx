import React, { useState } from 'react';
import { render, fireEvent } from '@testing-library/react';
import { BpmInput } from './BpmInput';

const Host = ({ onValue }: { onValue: (v: number) => void }) => {
  const [bpm, setBpm] = useState(100);
  return (
    <BpmInput
      min={20}
      max={400}
      value={bpm}
      onChange={(v) => {
        setBpm(v);
        onValue(v);
      }}
    />
  );
};

test('can be cleared and retyped without sticking to 0', () => {
  const values: number[] = [];
  const { container } = render(<Host onValue={(v) => values.push(v)} />);
  const input = container.querySelector('input') as HTMLInputElement;
  fireEvent.change(input, { target: { value: '' } });
  expect(input.value).toBe('');
  fireEvent.change(input, { target: { value: '1' } });
  fireEvent.change(input, { target: { value: '12' } });
  fireEvent.change(input, { target: { value: '120' } });
  expect(input.value).toBe('120');
  expect(values).toEqual([120]);
  fireEvent.change(input, { target: { value: '' } });
  fireEvent.blur(input);
  expect(input.value).toBe('120');
  fireEvent.change(input, { target: { value: '5' } });
  fireEvent.blur(input);
  expect(input.value).toBe('20');
});
