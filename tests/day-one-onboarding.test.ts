import { describe, expect, it } from 'vitest';
import {
  advanceActiveScene, createNewGameState, exportSaveJson, getActiveNode,
  importSaveJson, resolveSceneLineText, selectActiveSceneChoice, startScene
} from '@hsiabo/game-core';

describe('Day 1 semester goal', () => {
  for (const weekendChoice of [0, 1, 2, 3]) {
    for (const goalChoice of [0, 1, 2]) {
      it(`keeps VEX choice ${weekendChoice} and completes goal choice ${goalChoice}`, () => {
        let state = createNewGameState({ startWithIntroScene: false, fictionalRomanceEnabled: true });
        state.completedScenes['common.01'] = { count: 1, firstDay: 1, lastDay: 1 };
        state = startScene(state, 'common.02').state;
        const visited: string[] = [];
        for (let i = 0; state.activeScene && i < 100; i++) {
          const node = getActiveNode(state.activeScene);
          expect(node).not.toBeNull();
          if (!node) break;
          visited.push(node.id);
          state = node.type === 'choice'
            ? selectActiveSceneChoice(state, node.id === 'weekend_reply' ? weekendChoice : goalChoice).state
            : advanceActiveScene(state).state;
        }
        expect(state.activeScene).toBeNull();
        expect(state.completedScenes['common.02']).toBeDefined();
        expect(visited).toContain('semester_goal_choice');
        expect(state.flags['opening.vex_saturday_reply']).toBe(weekendChoice === 1 ? 'pending' : 'promised');
      });
    }
  }

  it('keeps friendship-only wording and tutorial flags across save export', () => {
    const state = createNewGameState({ startWithIntroScene: false, fictionalRomanceEnabled: false });
    state.flags['day1_tutorial_enabled'] = true;
    state.flags['day1_tutorial_skipped'] = true;
    const started = startScene(state, 'common.02').state;
    const goal = findGoalNode();
    expect(resolveSceneLineText(started, goal, 'common.02')).toContain('朋友');
    const restored = importSaveJson(exportSaveJson(state));
    expect(restored.state?.flags['day1_tutorial_skipped']).toBe(true);
  });
});

function findGoalNode() {
  const state = createNewGameState({ startWithIntroScene: false });
  state.completedScenes['common.01'] = { count: 1, firstDay: 1, lastDay: 1 };
  let scene = startScene(state, 'common.02').state;
  for (let i = 0; scene.activeScene && i < 100; i++) {
    const node = getActiveNode(scene.activeScene);
    if (node?.id === 'semester_goal_02' && node.type === 'line') return node;
    scene = node?.type === 'choice' ? selectActiveSceneChoice(scene, 0).state : advanceActiveScene(scene).state;
  }
  throw new Error('semester goal line not reached');
}
