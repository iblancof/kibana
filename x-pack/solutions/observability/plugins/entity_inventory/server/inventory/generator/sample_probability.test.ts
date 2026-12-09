/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { chooseSampleProbability } from './sample_probability';

const FROM = '2026-10-12T00:00:00.000Z';
const MINUTE_MS = 60_000;

const windowOf = (minutes: number) => ({
  from: FROM,
  to: new Date(Date.parse(FROM) + minutes * MINUTE_MS).toISOString(),
});

describe('chooseSampleProbability', () => {
  it.each([
    ['15 minutes', 15],
    ['30 minutes', 30],
    ['45 minutes', 45],
    ['59 minutes, the longest window that stays exact', 59],
  ])('keeps the query exact for %s', (_label, minutes) => {
    expect(chooseSampleProbability(windowOf(minutes))).toBeUndefined();
  });

  it.each([
    ['1 hour, the shortest window that is sampled', 60, 0.074],
    ['90 minutes', 90, 0.05],
    ['2 hours', 120, 0.038],
    ['3 hours', 180, 0.026],
    ['6 hours', 360, 0.013],
    ['12 hours', 720, 0.007],
    ['24 hours', 1440, 0.004],
    ['3 days', 4320, 0.002],
  ])('samples %s with a probability of %f', (_label, minutes, probability) => {
    expect(chooseSampleProbability(windowOf(minutes))).toBe(probability);
  });

  it('never goes below the minimum probability', () => {
    expect(chooseSampleProbability(windowOf(10_080))).toBe(0.001);
    expect(chooseSampleProbability(windowOf(525_600))).toBe(0.001);
  });

  it('chooses the same probability for windows that differ by a few milliseconds', () => {
    const base = windowOf(180);
    const slightlyLonger = { ...base, to: new Date(Date.parse(base.to) + 7).toISOString() };

    expect(chooseSampleProbability(slightlyLonger)).toBe(chooseSampleProbability(base));
  });

  it('keeps the loss of a value that reports once a minute under the budget', () => {
    for (const minutes of [60, 180, 360, 1440, 4320]) {
      const probability = chooseSampleProbability(windowOf(minutes)) as number;

      expect(Math.pow(1 - probability, minutes)).toBeLessThanOrEqual(0.01);
    }
  });

  it.each([
    ['an empty window', { from: FROM, to: FROM }],
    ['a window that ends before it starts', { from: '2026-10-12T01:00:00.000Z', to: FROM }],
    ['a bound that is not a date', { from: 'yesterday', to: FROM }],
  ])('keeps the query exact for %s', (_label, window) => {
    expect(chooseSampleProbability(window)).toBeUndefined();
  });
});
