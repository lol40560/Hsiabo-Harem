import type { AuthoredScene, SceneNode } from './types';

// The original ending remains frozen. Keep this optional continuation separate
// so its dialogue and art can be authored independently later.
const continuation: SceneNode[] = [
  { id: 'epilogue_intro', type: 'line', speaker: 'narrator', text: '過了一段時間，已成年的兩人在一個安靜的夜晚相聚。', expression: null, portrait: null, next: 'epilogue_choice' },
  { id: 'epilogue_choice', type: 'choice', choices: [
    { label: '繼續這個夜晚。', conditions: [], effects: [], next: 'epilogue_placeholder' },
    { label: '跳到隔天早晨。', conditions: [], effects: [], next: 'epilogue_morning' },
    { label: '今晚先到這裡。', conditions: [], effects: [], next: 'epilogue_stop' }
  ] },
  { id: 'epilogue_placeholder', type: 'line', speaker: 'narrator', text: '兩人確認彼此的心意，共度了安靜的夜晚。', expression: null, portrait: null, next: 'epilogue_morning' },
  { id: 'epilogue_morning', type: 'line', speaker: 'qvb', text: '早安。今天要不要一起去吃早餐？', expression: 'smile', portrait: 'characters/qvb/vn/smile.png', next: 'epilogue_reply' },
  { id: 'epilogue_reply', type: 'line', speaker: 'hsiabo', text: '好啊，我們慢慢走過去。', expression: 'smile', portrait: 'characters/hsiabo/vn/smile.png', next: 'n001' },
  { id: 'epilogue_stop', type: 'line', speaker: 'qvb', text: '好啊，沒有關係。我們慢慢來。', expression: 'smile', portrait: 'characters/qvb/vn/smile.png', next: 'n001' }
];

export function addQvbEpilogue(scene: AuthoredScene): AuthoredScene {
  if (scene.id !== 'qvb.ending.romance') return scene;
  return {
    ...scene,
    nodes: [
      ...scene.nodes.map((node) => node.id === 'e08' && node.type === 'line'
        ? { ...node, next: 'epilogue_intro' }
        : node),
      ...continuation
    ]
  };
}
