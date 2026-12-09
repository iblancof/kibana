/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import type { QueryPlan } from './types';
import { assertValidLimit, assertValidSampleProbability, sourceCommandOf } from './utils';

const planOf = (engine: QueryPlan['engine']): QueryPlan => ({
  index: 0,
  sourceIndex: 0,
  indexPattern: 'metrics-example-*',
  attributes: [],
  metrics: [],
  engine,
});

describe('assertValidLimit', () => {
  it.each([1, 100, 9999])('accepts the limit %s', (limit) => {
    expect(() => assertValidLimit(limit, 'list query')).not.toThrow();
  });

  it.each([0, -1, 1.5, NaN])('rejects the limit %s', (limit) => {
    expect(() => assertValidLimit(limit, 'list query')).toThrow(RangeError);
  });

  it('names the query and the limit in the message', () => {
    expect(() => assertValidLimit(0, 'attribute values query')).toThrow(
      'attribute values query limit must be a positive integer, got 0'
    );
  });
});

describe('assertValidSampleProbability', () => {
  it.each([0.001, 0.5, 0.999])('accepts the probability %s', (probability) => {
    expect(() => assertValidSampleProbability(probability, 'list query')).not.toThrow();
  });

  it.each([0, 1, -0.1, 1.5, NaN])('rejects the probability %s', (probability) => {
    expect(() => assertValidSampleProbability(probability, 'list query')).toThrow(RangeError);
  });

  it('names the query and the probability in the message', () => {
    expect(() => assertValidSampleProbability(1, 'attribute values query')).toThrow(
      'attribute values query sample probability must be above 0 and below 1, got 1'
    );
  });
});

describe('sourceCommandOf', () => {
  it('reads the time-series indices of the pattern under TS', () => {
    expect(sourceCommandOf(planOf('TS'))).toBe('TS metrics-example-*');
  });

  it('reads the other indices of the pattern under FROM, with the index mode', () => {
    expect(sourceCommandOf(planOf('FROM'))).toBe('FROM metrics-example-* METADATA _index_mode');
  });
});
