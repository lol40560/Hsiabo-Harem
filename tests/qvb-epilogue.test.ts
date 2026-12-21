import { describe, expect, it } from 'vitest';
import { SCENES_BY_ID } from '@hsiabo/content';

describe('QVB epilogue', () => {
  it('lets players continue, skip to morning, or stop without changing ending effects', () => {
    const scene = SCENES_BY_ID['qvb.ending.romance'];
    const nodes = new Map(scene.nodes.map((node) => [node.id, node]));
    const choice = nodes.get('epilogue_choice');
    expect(choice?.type).toBe('choice');
    if (choice?.type !== 'choice') throw new Error('Missing epilogue choice');
    expect(choice.choices.map((option) => option.next)).toEqual([
      'epilogue_placeholder', 'epilogue_morning', 'epilogue_stop'
    ]);
    for (const option of choice.choices) {
      expect(option.effects).toEqual([]);
      let id = option.next;
      const visited = new Set<string>();
      while (id !== 'n001') {
        expect(visited.has(id)).toBe(false);
        visited.add(id);
        const node = nodes.get(id);
        expect(node?.type).toBe('line');
        if (node?.type !== 'line') throw new Error(`Invalid branch at ${id}`);
        id = node.next;
      }
    }
    expect(nodes.get('n001')).toMatchObject({ type: 'end', effects: [
      { type: 'unlock_ending', endingId: 'qvb.ending.romance' },
      { type: 'set_flag', key: 'qvb.outcome', value: 'romance' }
    ] });
  });
});
