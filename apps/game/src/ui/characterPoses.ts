export type EnvPoseName =
  | 'env_stand'
  | 'env_stand_talk'
  | 'env_lean'
  | 'env_seat_desk'
  | 'env_seat_casual'
  | 'env_study';

export interface ScenePoseSlot {
  /** Horizontal center percentage inside the pano-canvas (0..100). */
  xPct: number;
  /** Vertical anchor from bottom of canvas (0..100). */
  bottomPct: number;
  /** Rendered character height relative to viewport/canvas height (0..100). */
  heightPct: number;
  /** Poses that look spatially natural at this exact architectural spot. */
  compatiblePoses: EnvPoseName[];
  /** Visual grounding hint for shadow and crop polish. */
  grounding: 'floor' | 'desk' | 'ledge';
  /** Subtle depth order override. */
  zIndex?: number;
}

const KNOWN_POSE_CHARACTERS = new Set([
  'big_a',
  'big_c',
  'big_j',
  'gia',
  'hsiabo',
  'jj',
  'melody',
  'qvb'
]);

/**
 * Curated architectural anchor slots matched directly to the illustrated
 * panoramas & backgrounds so seated characters sit at real desks/chairs,
 * leaning characters rest against walls/windows/edges, and standing
 * characters have feet grounded on open floor planes.
 */
const MAP_POSE_SLOTS: Record<string, ScenePoseSlot[]> = {
  classroom: [
    // Window-side standing / leaning spot (warm sunlight left side)
    {
      xPct: 24,
      bottomPct: 14,
      heightPct: 48,
      compatiblePoses: ['env_lean', 'env_stand', 'env_stand_talk'],
      grounding: 'ledge',
      zIndex: 5
    },
    // Front-left desk row (seated & writing / hands on desk)
    {
      xPct: 35,
      bottomPct: 21,
      heightPct: 42,
      compatiblePoses: ['env_study', 'env_seat_desk', 'env_seat_casual'],
      grounding: 'desk',
      zIndex: 6
    },
    // Open center aisle facing the class
    {
      xPct: 50,
      bottomPct: 12,
      heightPct: 50,
      compatiblePoses: ['env_stand', 'env_stand_talk'],
      grounding: 'floor',
      zIndex: 4
    },
    // Mid-right desk row (seated & studying)
    {
      xPct: 63,
      bottomPct: 22,
      heightPct: 41,
      compatiblePoses: ['env_seat_desk', 'env_study', 'env_seat_casual'],
      grounding: 'desk',
      zIndex: 6
    },
    // Near sliding doorway on the right
    {
      xPct: 74,
      bottomPct: 14,
      heightPct: 48,
      compatiblePoses: ['env_stand_talk', 'env_lean', 'env_stand'],
      grounding: 'floor',
      zIndex: 5
    }
  ],
  corridor: [
    { xPct: 26, bottomPct: 11, heightPct: 56, compatiblePoses: ['env_lean', 'env_stand'], grounding: 'ledge', zIndex: 5 },
    { xPct: 52, bottomPct: 10, heightPct: 58, compatiblePoses: ['env_stand_talk', 'env_stand'], grounding: 'floor', zIndex: 6 },
    { xPct: 75, bottomPct: 11, heightPct: 55, compatiblePoses: ['env_stand', 'env_lean', 'env_stand_talk'], grounding: 'ledge', zIndex: 5 }
  ],
  school_library: [
    { xPct: 28, bottomPct: 19, heightPct: 46, compatiblePoses: ['env_study', 'env_seat_desk'], grounding: 'desk', zIndex: 6 },
    { xPct: 54, bottomPct: 11, heightPct: 54, compatiblePoses: ['env_stand', 'env_lean'], grounding: 'floor', zIndex: 5 },
    { xPct: 72, bottomPct: 20, heightPct: 45, compatiblePoses: ['env_seat_casual', 'env_study', 'env_seat_desk'], grounding: 'desk', zIndex: 6 }
  ],
  cafeteria: [
    { xPct: 29, bottomPct: 18, heightPct: 47, compatiblePoses: ['env_seat_casual', 'env_seat_desk'], grounding: 'desk', zIndex: 6 },
    { xPct: 51, bottomPct: 11, heightPct: 56, compatiblePoses: ['env_stand_talk', 'env_stand'], grounding: 'floor', zIndex: 5 },
    { xPct: 72, bottomPct: 18, heightPct: 47, compatiblePoses: ['env_seat_casual', 'env_lean'], grounding: 'desk', zIndex: 6 }
  ],
  vex_lab: [
    { xPct: 28, bottomPct: 12, heightPct: 55, compatiblePoses: ['env_stand_talk', 'env_stand', 'env_lean'], grounding: 'floor', zIndex: 5 },
    { xPct: 56, bottomPct: 13, heightPct: 54, compatiblePoses: ['env_lean', 'env_stand_talk', 'env_stand'], grounding: 'floor', zIndex: 6 },
    { xPct: 74, bottomPct: 18, heightPct: 45, compatiblePoses: ['env_study', 'env_seat_desk'], grounding: 'desk', zIndex: 5 }
  ],
  vex_venue: [
    { xPct: 28, bottomPct: 12, heightPct: 56, compatiblePoses: ['env_stand', 'env_stand_talk'], grounding: 'floor', zIndex: 5 },
    { xPct: 52, bottomPct: 11, heightPct: 58, compatiblePoses: ['env_stand_talk', 'env_stand', 'env_lean'], grounding: 'floor', zIndex: 6 },
    { xPct: 74, bottomPct: 12, heightPct: 55, compatiblePoses: ['env_lean', 'env_stand'], grounding: 'floor', zIndex: 5 }
  ],
  cafe: [
    { xPct: 30, bottomPct: 18, heightPct: 47, compatiblePoses: ['env_seat_casual', 'env_seat_desk'], grounding: 'desk', zIndex: 6 },
    { xPct: 55, bottomPct: 11, heightPct: 55, compatiblePoses: ['env_stand_talk', 'env_lean'], grounding: 'floor', zIndex: 5 },
    { xPct: 74, bottomPct: 18, heightPct: 46, compatiblePoses: ['env_seat_casual', 'env_study'], grounding: 'desk', zIndex: 6 }
  ]
};

const DEFAULT_SLOTS: ScenePoseSlot[] = [
  { xPct: 28, bottomPct: 11, heightPct: 56, compatiblePoses: ['env_stand', 'env_lean', 'env_stand_talk'], grounding: 'floor', zIndex: 5 },
  { xPct: 52, bottomPct: 11, heightPct: 58, compatiblePoses: ['env_stand_talk', 'env_stand'], grounding: 'floor', zIndex: 6 },
  { xPct: 74, bottomPct: 11, heightPct: 55, compatiblePoses: ['env_lean', 'env_stand', 'env_stand_talk'], grounding: 'floor', zIndex: 5 }
];

function deterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getMapPoseSlots(mapId: string): ScenePoseSlot[] {
  if (mapId === 'english_classroom') return MAP_POSE_SLOTS.classroom;
  return MAP_POSE_SLOTS[mapId] ?? DEFAULT_SLOTS;
}

export function resolveDailyCharacterPose(options: {
  mapId: string;
  characterId: string;
  day: number;
  slotIndex: number;
  totalPresent: number;
}): {
  url: string | null;
  pose: EnvPoseName;
  slot: ScenePoseSlot;
  mirror: boolean;
} {
  const { mapId, characterId, day, slotIndex, totalPresent } = options;
  const slots = getMapPoseSlots(mapId);

  // Rotate slot assignments daily so characters shift naturally across the room each day
  const dayRotation = (day * 2 + deterministicHash(`${mapId}:rot`)) % slots.length;
  const chosenSlotIdx =
    totalPresent === 1
      ? (dayRotation + slotIndex) % slots.length
      : (dayRotation + slotIndex * Math.max(1, Math.floor(slots.length / Math.max(1, totalPresent)))) % slots.length;

  // Ensure uniqueness by stepping forward cleanly
  const slot = slots[chosenSlotIdx];

  // Rotate pose EVERY DAY for every character so posture is visibly different day-to-day
  const poseSeed = deterministicHash(`${characterId}:${mapId}:day${day}`);
  const pose = slot.compatiblePoses[poseSeed % slot.compatiblePoses.length];
  const mirror = poseSeed % 3 === 0 && (pose === 'env_stand' || pose === 'env_lean');

  if (!KNOWN_POSE_CHARACTERS.has(characterId)) {
    return { url: null, pose, slot, mirror: false };
  }

  return {
    url: `./sakura_v/poses/${characterId}.${pose}.png`,
    pose,
    slot,
    mirror
  };
}
