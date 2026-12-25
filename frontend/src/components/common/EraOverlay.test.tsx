import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, render } from '@testing-library/react';
import EraOverlay from './EraOverlay';

describe('EraOverlay', () => {
  it('closes by itself even though the game re-renders every second', () => {
    vi.useFakeTimers();
    const finished = vi.fn();
    const overlay = () => (
      <EraOverlay
        eraName="Era"
        quote="Quote"
        population={500}
        age="dawn"
        onFinished={() => finished()}
      />
    );
    const { rerender } = render(overlay());
    for (let second = 0; second < 7; second++) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      rerender(overlay());
    }
    vi.useRealTimers();
    expect(finished).toHaveBeenCalledTimes(1);
  });
});
