import { describe, expect, it } from 'vitest';

import { calculateVirtualGridWindow, calculateVirtualWindow, TERMINAL_FILE_ROW_HEIGHT } from '../virtualList';

describe('terminal file virtual list', () => {
  it('keeps grid rows aligned and renders a bounded slice in large directories', () => {
    const result = calculateVirtualGridWindow(10_003, 12_000, 480, 848);
    expect(result.columns).toBe(8);
    expect(result.start).toBe(784);
    expect(result.end).toBe(848);
    expect(result.offset).toBe(11_760);
    expect(result.totalHeight).toBe(1251 * 120);
  });

  it('keeps the final partial row visible when widening a scrolled window', () => {
    const result = calculateVirtualGridWindow(101, 11_000, 480, 848);
    expect(result.end).toBe(101);
    expect(result.start).toBeLessThan(result.end);
    expect(calculateVirtualGridWindow(3, 0, 0, 0).columns).toBe(1);
    expect(calculateVirtualGridWindow(0, 100, 480, 848)).toMatchObject({ start: 0, end: 0, totalHeight: 0 });
  });
  it('renders only the viewport plus overscan for large directories', () => {
    const result = calculateVirtualWindow(10_000, 15_000, 600);

    expect(result.start).toBeGreaterThan(0);
    expect(result.end - result.start).toBeLessThan(50);
    expect(result.totalHeight).toBe(10_000 * TERMINAL_FILE_ROW_HEIGHT);
    expect(result.offset).toBe(result.start * TERMINAL_FILE_ROW_HEIGHT);
  });

  it('keeps the first rows available before the viewport is measured', () => {
    const result = calculateVirtualWindow(1_000, 0, 0);

    expect(result.start).toBe(0);
    expect(result.end).toBeGreaterThan(0);
    expect(result.end).toBeLessThan(40);
  });
});
