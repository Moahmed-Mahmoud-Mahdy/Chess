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
      ar: 'تختار نوع قطعة وهمية وتزرع نسختين منها في أماكن تحددها لخداع خصمك!',
      en: 'Pick a piece type and place 2 decoy illusions on squares you choose!',
    },
    targetingHint: {
      ar: 'اختر نوع القطعة ثم حدّد مربعين فارغين للسراب',
      en: 'Pick a piece type, then click 2 empty squares',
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
      ar: 'تختار بإيدك 3 مربعات فارغة تولّعهم بالحمم تمنع خصمك يدخلها 20 ثانية!',
      en: 'Pick 3 empty squares to ignite with lava, blocking your rival for 20s!',
    },
    targetingHint: {
      ar: 'اختر 3 مربعات فارغة لإشعال الحمم فيها',
      en: 'Click 3 empty squares to ignite with lava',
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
      ar: 'تغطي نصك من الرقعة بالرمل 10 ثواني تخفي قطعك وحركاتك عن خصمك!',
      en: 'Blanket your half of the board in sand for 10s, hiding your pieces!',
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
};

export function createInitialCharges(selected: PvpPowerId[]): Partial<Record<PvpPowerId, number>> {
  const map: Partial<Record<PvpPowerId, number>> = {};
  for (const id of selected) {
    map[id] = PVP_POWERS[id].maxUses;
  }
  return map;
}
