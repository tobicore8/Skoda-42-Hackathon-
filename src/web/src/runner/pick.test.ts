import { describe, expect, it } from 'vitest';
import { pickRenderer, type RendererRegistry } from './pick';

const Quiz = () => null;
const registry: RendererRegistry = { quiz: Quiz };

describe('pickRenderer', () => {
  it('returns the renderer registered for the mission type', () => {
    expect(pickRenderer(registry, 'quiz')).toEqual({ kind: 'renderer', component: Quiz });
  });

  it('reports a known type that has no renderer yet', () => {
    expect(pickRenderer(registry, 'meeting')).toEqual({ kind: 'missing' });
  });

  it('reports a type that is not in the contract', () => {
    expect(pickRenderer(registry, 'hologram')).toEqual({ kind: 'unknown' });
    expect(pickRenderer(registry, 'toString')).toEqual({ kind: 'unknown' });
  });
});
