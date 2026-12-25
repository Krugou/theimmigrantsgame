import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useGuideAction } from './useGuideAction';

const Harness = ({ guide }: { guide: () => void }) => {
  const guideProps = useGuideAction(guide);
  return (
    <>
      <button {...guideProps}>guide</button>
      <button>other</button>
    </>
  );
};

describe('useGuideAction', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts one press once, even though the browser also sends a click', () => {
    const guide = vi.fn();
    render(<Harness guide={guide} />);
    const button = screen.getByText('guide');
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.pointerUp(button);
    fireEvent.click(button, { detail: 1 });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(guide).toHaveBeenCalledTimes(1);
  });

  it('repeats while held and stops on release', () => {
    const guide = vi.fn();
    render(<Harness guide={guide} />);
    const button = screen.getByText('guide');
    fireEvent.pointerDown(button, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(450 + 350 * 2);
    });
    expect(guide).toHaveBeenCalledTimes(4);
    fireEvent.pointerUp(button);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(guide).toHaveBeenCalledTimes(4);
  });

  it('works with Enter and Space, but leaves Space on other buttons alone', () => {
    const guide = vi.fn();
    render(<Harness guide={guide} />);
    fireEvent.click(screen.getByText('guide'), { detail: 0 });
    expect(guide).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.body, { code: 'Space' });
    fireEvent.keyDown(document.body, { code: 'Space', repeat: true });
    fireEvent.keyUp(document.body, { code: 'Space' });
    expect(guide).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(screen.getByText('other'), { code: 'Space' });
    expect(guide).toHaveBeenCalledTimes(2);
  });
});
