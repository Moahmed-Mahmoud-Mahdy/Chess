import type { LocalizedText, PvpPowerId } from '../types/game';

export interface PvpPowerDefinition {
  id: PvpPowerId;
  name: LocalizedText;
  shortDesc: LocalizedText;
  targetingHint: LocalizedText;
  maxUses: number;
  accentColor: string;
  accentSoft: string;
  needsTargeting: boolean;
}

export const PVP_POWER_ORDER: PvpPowerId[] = [
  'water',
  'ice',
  'shadow',
  'volcano',
  'desert',
  'time',
  'lightning',
  'shield',
  'trap',
];

export const PVP_POWERS: Record<PvpPowerId, PvpPowerDefinition> = {
  water: {
    id: 'water',
    name: { ar: 'موجة الانزلاق', en: 'Tidal Slide' },
    shortDesc: {
      ar: 'تختار قطعة لخصمك وتزحلقها لمربع فاضي قريب (1–2 مربع) بدل ما تتسرق!',
      en: 'Pick an enemy piece and slide it with a wave to a nearby empty square (1–2 tiles)!',
    },
    targetingHint: {
      ar: 'اختر قطعة الخصم التي تريد زحلقتها بالماء',
      en: 'Click an opponent piece to push with a wave',
    },
    maxUses: 2,
    accentColor: '#2ea8c9',
    accentSoft: 'rgba(46, 168, 201, 0.18)',
    needsTargeting: true,
  },
  ice: {
    id: 'ice',
    name: { ar: 'تجميد جليدي', en: 'Targeted Freeze' },
    shortDesc: {
      ar: 'تختار بإيدك قطعة معينة من قطع خصمك وتجمّدها لمدة دورين!',
      en: 'Choose a specific opponent piece to freeze solid for 2 turns!',
    },
    targetingHint: {
      ar: 'اختر قطعة الخصم التي تريد تجميدها',
      en: 'Click an opponent piece to freeze',
    },
    maxUses: 2,
    accentColor: '#69b8f5',
    accentSoft: 'rgba(105, 184, 245, 0.18)',
    needsTargeting: true,
  },
  shadow: {
    id: 'shadow',
    name: { ar: 'زرع السراب', en: 'Plant Mirage' },
    shortDesc: {
      ar: 'تختار أي قطعة (أو تستنسخ قطعة من قطعك) وتزرع حتى نسختين سراب بدون أي فرق ظاهر للخصم وتقدر تحركهم كقطع حقيقية!',
      en: 'Pick any piece (or click your own piece to clone) and plant up to 2 indistinguishable movable mirages!',
    },
    targetingHint: {
      ar: 'اختر نوع القطعة (أو اضغط على قطعة من قطعك) ثم حدّد مربعين فارغين',
      en: 'Pick a piece type (or click your own piece to clone), then click 2 empty squares',
    },
    maxUses: 2,
    accentColor: '#b57edc',
    accentSoft: 'rgba(181, 126, 220, 0.18)',
    needsTargeting: true,
  },
  volcano: {
    id: 'volcano',
    name: { ar: 'حمم البركان', en: 'Molten Wall' },
    shortDesc: {
      ar: 'تختار بإيدك 3 مربعات فارغة تولّعهم بالحمم 10 ثواني — ولو حاصرت الملك في النار وعملت كش بدون مهرب أو تضحية تتحسب مات!',
      en: 'Ignite 3 empty squares with lava for 10s — trap the King in fire + check with no escape or block for Lava Checkmate!',
    },
    targetingHint: {
      ar: 'اختر 3 مربعات فارغة لإشعال الحمم فيها (10 ثواني)',
      en: 'Click 3 empty squares to ignite with lava (10s)',
    },
    maxUses: 2,
    accentColor: '#e85d2a',
    accentSoft: 'rgba(232, 93, 42, 0.18)',
    needsTargeting: true,
  },
  desert: {
    id: 'desert',
    name: { ar: 'عاصفة الرمال', en: 'Sandstorm Veil' },
    shortDesc: {
      ar: 'تغطي نصك من الرقعة بالرمل 30 ثانية تخفي قطعك وحركاتك عن خصمك!',
      en: 'Blanket your half of the board in sand for 30s, hiding your pieces!',
    },
    targetingHint: {
      ar: 'تنطلق فوراً على نصفك من الرقعة',
      en: 'Instant cast over your half of the board',
    },
    maxUses: 2,
    accentColor: '#e2a84b',
    accentSoft: 'rgba(226, 168, 75, 0.18)',
    needsTargeting: false,
  },
  time: {
    id: 'time',
    name: { ar: 'إرجاع الزمن', en: 'Time Rewind' },
    shortDesc: {
      ar: 'استخدام واحد فقط: ترجّع آخر دور كامل للخلف وتسرق 15 ثانية من خصمك!',
      en: 'Single use: rewind the last turn and steal 15 seconds from your rival!',
    },
    targetingHint: {
      ar: 'يُستخدم بعد لعب نقلة لإرجاع الزمن وسرقة 15ث',
      en: 'Instant cast to rewind the previous turn & steal 15s',
    },
    maxUses: 1,
    accentColor: '#d9a441',
    accentSoft: 'rgba(217, 164, 65, 0.18)',
    needsTargeting: false,
  },
  lightning: {
    id: 'lightning',
    name: { ar: 'تبديل البرق', en: 'Lightning Swap' },
    shortDesc: {
      ar: 'تختار أي قطعتين على الرقعة (بتوعك أو بتوع خصمك، قدام أو ورا، ما عدا الملك) وتبدّل أماكنهم فوراً بلمح البرق!',
      en: 'Pick ANY 2 non-king pieces on the board (yours, rival’s, or cross-side) and swap their squares in a flash!',
    },
    targetingHint: {
      ar: 'اختر أي قطعتين على الرقعة (ما عدا الملك) لتبديل أماكنهما بالبرق',
      en: 'Click any 2 non-king pieces on the board to swap positions',
    },
    maxUses: 2,
    accentColor: '#ffd43b',
    accentSoft: 'rgba(255, 212, 59, 0.18)',
    needsTargeting: true,
  },
  shield: {
    id: 'shield',
    name: { ar: 'درع الحصن', en: 'Aegis Shield' },
    shortDesc: {
      ar: 'تحمي قطعة من قطعك (غير الملك) بدرع طاقة يمنع خصمك ياكلها في دوره الجاي!',
      en: 'Wrap 1 of your own non-king pieces in a capture-proof shield for the rival’s next turn!',
    },
    targetingHint: {
      ar: 'اختر قطعة من قطعك لحمايتها بدرع الحصن',
      en: 'Click one of your pieces to shield from capture',
    },
    maxUses: 2,
    accentColor: '#2dd4bf',
    accentSoft: 'rgba(45, 212, 191, 0.18)',
    needsTargeting: true,
  },
  trap: {
    id: 'trap',
    name: { ar: 'الفخ الخفي', en: 'Hidden Trap' },
    shortDesc: {
      ar: 'تزرع 4 فخاخ مخفية في المرة الواحدة على مربعات تختارها — لو خصمك وقف عليهم يتجمّد دورين وتسرق 8 ثواني!',
      en: 'Plant 4 secret traps per cast on empty squares — if rival steps on one, they freeze 2 turns & lose 8s!',
    },
    targetingHint: {
      ar: 'اختر 4 مربعات فارغة لزرع فخاخ مخفية لا يراها خصمك',
      en: 'Click 4 empty squares to plant secret stasis traps',
    },
    maxUses: 2,
    accentColor: '#f43f5e',
    accentSoft: 'rgba(244, 63, 94, 0.18)',
    needsTargeting: true,
  },
};

export function createInitialCharges(selected: PvpPowerId[]): Partial<Record<PvpPowerId, number>> {
  const map: Partial<Record<PvpPowerId, number>> = {};
  for (const id of selected) {
    map[id] = PVP_POWERS[id].maxUses;
  }
  return map;
}
