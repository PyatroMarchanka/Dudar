import { getClicks } from './melodyRoll';

describe('getClicks', () => {
  it('clicks every beat, higher on the first beat of a bar', () => {
    const clicks = getClicks({ timeSignature: '3/4', ppq: 480 }, 480 * 6);
    expect(clicks.map((click) => click[1])).toEqual([0, 480, 960, 1440, 1920, 2400]);
    expect(clicks.map((click) => click[0])).toEqual([-1, -2, -2, -1, -2, -2]);
  });

  it('clicks eighths in x/8 meters', () => {
    expect(getClicks({ timeSignature: '6/8', ppq: 480 }, 1440)).toHaveLength(6);
  });
});
