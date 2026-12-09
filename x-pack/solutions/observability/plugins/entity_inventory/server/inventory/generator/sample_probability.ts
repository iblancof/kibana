/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { TimeWindow } from './types';

const MS_PER_MINUTE = 60_000;
const LOSS_BUDGET = 0.01;
const MAX_SAMPLE_PROBABILITY = 0.075;
const MIN_SAMPLE_PROBABILITY = 0.001;
const PROBABILITY_STEP = 0.001;

/**
 * The probability to keep each document with `SAMPLE`, or `undefined` when the query should stay
 * exact. A value with `k` documents in the window is missed with probability `(1 - p)^k`. Taking a
 * value that reports once a minute, `k` is the window in minutes, and `p` is the one that misses
 * it with the loss budget. Above the maximum, sampling was not faster in our measurements.
 */
export const chooseSampleProbability = ({ from, to }: TimeWindow): number | undefined => {
  const windowMinutes = (Date.parse(to) - Date.parse(from)) / MS_PER_MINUTE;
  if (!Number.isFinite(windowMinutes) || windowMinutes <= 0) {
    return undefined;
  }

  const exactProbability = 1 - Math.pow(LOSS_BUDGET, 1 / windowMinutes);
  const roundedProbability =
    Math.round(Math.ceil(exactProbability / PROBABILITY_STEP - 1e-9) * PROBABILITY_STEP * 1e6) /
    1e6;

  if (roundedProbability > MAX_SAMPLE_PROBABILITY) {
    return undefined;
  }
  return Math.max(roundedProbability, MIN_SAMPLE_PROBABILITY);
};
