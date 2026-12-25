import type { BoardTheme, BossDefinition, BossId, Difficulty } from '../types/game';

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'classic',
    name: { ar: 'أخضر Chess.com', en: 'Chess.com Green' },
    light: '#ebecd0',
    dark: '#739552',
    highlightLight: '#f5f682',
    highlightDark: '#b9ca43',
    selected: 'rgba(245, 246, 130, 0.82)',
  },
  {
    id: 'walnut',
    name: { ar: 'خشب كلاسيكي', en: 'Classic Wood' },
    light: '#f0d9b5',
    dark: '#b58863',
    highlightLight: '#f7ec74',
    highlightDark: '#d6bc48',
    selected: 'rgba(247, 236, 116, 0.78)',
  },
  {
    id: 'slate',
    name: { ar: 'أزرق جليدي', en: 'Icy Sea' },
    light: '#dee3e6',
    dark: '#789bb3',
    highlightLight: '#d9ec94',
    highlightDark: '#8eb667',
    selected: 'rgba(217, 236, 148, 0.78)',
  },
  {
    id: 'tournament',
    name: { ar: 'رملي صحراوي', en: 'Desert Stone' },
    light: '#efe2c7',
    dark: '#b48a57',
    highlightLight: '#f5d472',
    highlightDark: '#d5a843',
    selected: 'rgba(245, 212, 114, 0.75)',
  },
];

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: { ar: string; en: string }; color: string; stars: number }
> = {
  easy: { label: { ar: 'سهل', en: 'Easy' }, color: '#81b64c', stars: 1 },
  medium: { label: { ar: 'متوسط', en: 'Medium' }, color: '#e5a93c', stars: 2 },
  hard: { label: { ar: 'صعب', en: 'Hard' }, color: '#e06b35', stars: 3 },
  nightmare: { label: { ar: 'كابوس', en: 'Nightmare' }, color: '#d94848', stars: 4 },
};

export const BOSSES: Record<BossId, BossDefinition> = {
  desert: {
    id: 'desert',
    name: { ar: 'الفرعون رِمال', en: 'Pharaoh Rimal' },
    title: { ar: 'سيد العواصف والرمال المتحركة', en: 'Lord of Shifting Sands' },
    element: { ar: 'صحراء', en: 'Desert' },
    cheatName: { ar: 'عاصفة الرمال العمياء', en: 'Blinding Sandstorm' },
    cheatShort: {
      ar: 'يغرق نص الرقعة بتاعه بالرمل 10 ثواني ويخفي قطعه ومعاينة حركاتك',
      en: 'Buries his half in blowing sand, hiding pieces and move hints',
    },
    cheatDescription: {
      ar: 'كل فترة بيثير عاصفة رملية تغطي النصف العلوي من الرقعة تماماً، فلا ترى قطعه ولا نقاط الحركة المتاحة داخل الرمل وتضطر تعتمد على ذاكرتك!',
      en: 'Periodically whips up a dense sandstorm over his half of the board, concealing all enemy pieces and legal move indicators inside the storm.',
    },
    accentColor: '#e2a84b',
    accentSoft: 'rgba(226, 168, 75, 0.16)',
    boardTint: 'rgba(218, 162, 68, 0.14)',
    badgeIcon: 'sand',
    difficulties: {
      easy: {
        elo: 850,
        aiDepth: 1,
        aiRandomness: 0.38,
        cooldownSec: 55,
        telegraphSec: 3,
        durationSec: 8,
        intensity: 4,
        summary: { ar: 'عاصفة 8 ثواني كل 55 ثانية (4 صفوف)', en: '8s storm every 55s (4 ranks)' },
      },
      medium: {
        elo: 1200,
        aiDepth: 2,
        aiRandomness: 0.16,
        cooldownSec: 45,
        telegraphSec: 3,
        durationSec: 10,
        intensity: 4,
        summary: { ar: 'عاصفة 10 ثواني كل 45 ثانية (4 صفوف)', en: '10s storm every 45s (4 ranks)' },
      },
      hard: {
        elo: 1600,
        aiDepth: 3,
        aiRandomness: 0.05,
        cooldownSec: 35,
        telegraphSec: 3,
        durationSec: 12,
        intensity: 4,
        summary: {
          ar: 'عاصفة 12 ثانية كل 35 ثانية + إخفاء آخر نقلة',
          en: '12s storm every 35s + hides last move',
        },
      },
      nightmare: {
        elo: 1950,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 27,
        telegraphSec: 3,
        durationSec: 15,
        intensity: 5,
        summary: {
          ar: 'عاصفة 15 ثانية تغطي 5 صفوف كل 27 ثانية!',
          en: '15s storm covering 5 ranks every 27s!',
        },
      },
    },
    dialogue: {
      intro: [
        { ar: 'احفظ أماكن قطعي كويس... الرملة مش هترحمك!', en: 'Memorize my pieces well... the sand spares no one!' },
        { ar: 'أهلاً بيك في صحرائي. هنشوف هتلعب إزاي وإنت مش شايف!', en: 'Welcome to my desert. Let us see you play blind!' },
      ],
      telegraph: [
        { ar: 'حاسس بالرياح؟ العاصفة الرملية جاية في السكة!', en: 'Feel that wind? A sandstorm is rolling in!' },
        { ar: 'غمّض عينك... الرمال بتتحرك دلوقتي!', en: 'Shield your eyes... the dunes are rising!' },
      ],
      cheatActivated: [
        { ar: 'هاهاها! وريني شطارتك وإنت مش شايف نص الرقعة!', en: 'Hahaha! Show me your skill when half the board is gone!' },
        { ar: 'الصحراء ابتلعت قطعي! بتتحرك فين بقى يا بطل؟', en: 'The desert swallowed my army! Where will you move now?' },
      ],
      cheatBlocked: [
        { ar: 'إيه الدرع ده؟! فرّقت العاصفة بتاعتي!', en: 'What is that shield?! You dispersed my storm!' },
        { ar: 'محظوظ... بس الرمال دايماً بترجع تاني!', en: 'Lucky block... but the sands always return!' },
      ],
      bossCapture: [
        { ar: 'ضربة من تحت الرمل! قطعة راحت منك.', en: 'A strike from beneath the dunes! Piece claimed.' },
        { ar: 'الصحراء بتاخد حقها دايماً.', en: 'The desert always collects its tribute.' },
      ],
      playerCapture: [
        { ar: 'مش بطّال... بس لسه العاصفة الجاية هتوجعك.', en: 'Not bad... wait until the next storm hits.' },
        { ar: 'استنى بس لما الرملة تنزل، هتندم!', en: 'Just wait until the dust settles, you will regret that!' },
      ],
      bossWinning: [
        { ar: 'التوهان في الصحراء نهايته معروفة.', en: 'Getting lost in the desert ends only one way.' },
      ],
      bossLosing: [
        { ar: 'إزاي شايف نقلاتي كويس كده؟! مستحيل!', en: 'How are you reading my moves so clearly?! Impossible!' },
      ],
      bossVictory: [
        { ar: 'الرمال دفنت ملكك للأبد. جرب تاني لو تقدر!', en: 'The sands have buried your king. Try again if you dare!' },
      ],
      playerVictory: [
        { ar: 'مستحيل! ذاكرتك أقوى من عواصف الصحراء كلها!', en: 'Impossible! Your memory outlasted every storm!' },
      ],
    },
  },

  water: {
    id: 'water',
    name: { ar: 'القبطان مَوج', en: 'Captain Abyss' },
    title: { ar: 'قرصان الأعماق وسارق القطع', en: 'Corsair of the Deep Tide' },
    element: { ar: 'مياه', en: 'Water' },
    cheatName: { ar: 'دوّامة سرقة الأعماق', en: 'Abyssal Piece Theft' },
    cheatShort: {
      ar: 'يفتح دوّامة مياه ويسرق قطعة من قطعك تماماً من الرقعة!',
      en: 'Summons a whirlpool that drags and steals one of your pieces!',
    },
    cheatDescription: {
      ar: 'كل فترة بتتشكل دوّامة مائية تحت واحدة من قطعك لمدة 3 ثواني، وبعدها تسحب القطعة وتسرقها لصف قطعه المأسورة. كل ما زادت الصعوبة بيسرق قطع أثقل!',
      en: 'Locks a swirling whirlpool onto one of your non-King pieces for 3 seconds, then drags it off the board forever. Higher difficulties target stronger pieces!',
    },
    accentColor: '#2ea8c9',
    accentSoft: 'rgba(46, 168, 201, 0.16)',
    boardTint: 'rgba(34, 148, 186, 0.13)',
    badgeIcon: 'water',
    difficulties: {
      easy: {
        elo: 900,
        aiDepth: 1,
        aiRandomness: 0.35,
        cooldownSec: 60,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 1,
        summary: { ar: 'يسرق بيدق كل 60 ثانية', en: 'Steals a Pawn every 60s' },
      },
      medium: {
        elo: 1250,
        aiDepth: 2,
        aiRandomness: 0.14,
        cooldownSec: 48,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 2,
        summary: { ar: 'يسرق بيدق أو حصان/فيل كل 48 ثانية', en: 'Steals Pawn or Minor piece every 48s' },
      },
      hard: {
        elo: 1620,
        aiDepth: 3,
        aiRandomness: 0.04,
        cooldownSec: 38,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 3,
        summary: { ar: 'يسرق حصان/فيل أو قلعة كل 38 ثانية', en: 'Steals Minor piece or Rook every 38s' },
      },
      nightmare: {
        elo: 1980,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 30,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 4,
        summary: { ar: 'يسرق أثقل قطعة عندك (حتى الوزير!) كل 30 ثانية', en: 'Steals your strongest piece (even Queen!) every 30s' },
      },
    },
    dialogue: {
      intro: [
        { ar: 'اربط قطعك كويس... الموج بتاعي بيسرق أي حاجة تعجبه!', en: 'Tie down your pieces... my tide steals whatever it fancies!' },
        { ar: 'قوانين الشطرنج؟ إحنا في عرض البحر يا صاحبي!', en: 'Rules of chess? Out here we follow pirate law!' },
      ],
      telegraph: [
        { ar: 'الدوّامة قفلت على قطعة من قطعك! ودّعها!', en: 'The whirlpool locked onto your piece! Say goodbye!' },
        { ar: 'الموج بيعلى... دي هتبقى غنيمة حلوة أوي!', en: 'The tide is rising... that piece will make fine loot!' },
      ],
      cheatActivated: [
        { ar: 'بلوب! القطعة دي بقت ملكي في قاع البحر!', en: 'Splash! That piece now belongs to the deep!' },
        { ar: 'سرقة نضيفة! العب باللي فاضل لك بقى!', en: 'Clean heist! Good luck playing with what is left!' },
      ],
      cheatBlocked: [
        { ar: 'آآآخ! الدرع كسر الدوّامة قبل ما أسرقها!', en: 'Arrgh! Your shield broke my whirlpool!' },
        { ar: 'أنقذتها المرة دي... بس البحر كبير!', en: 'Saved it this time... the ocean is patient!' },
      ],
      bossCapture: [
        { ar: 'غنيمة تانية للسفينة!', en: 'Another prize for the hold!' },
      ],
      playerCapture: [
        { ar: 'خدها براحتك، هسرق منك الأحسن منها حالاً!', en: 'Take it — I will steal something better in a second!' },
      ],
      bossWinning: [
        { ar: 'سفينتك بتغرق وقطعك بتختفي واحدة ورا التانية!', en: 'Your fleet is sinking piece by piece!' },
      ],
      bossLosing: [
        { ar: 'إزاي لسه واقف على رجلك بعد كل اللي سرقته؟!', en: 'How are you still standing after everything I stole?!' },
      ],
      bossVictory: [
        { ar: 'أهلاً بملكك في قاع المحيط! غلبتك بالبحر وبالشطرنج!', en: 'Welcome to the ocean floor! Outplayed and out-pirated!' },
      ],
      playerVictory: [
        { ar: 'أرفع لك القبعة يا كابتن! حتى سرقة البحر مقدرتش عليك!', en: 'Hats off to you! Not even the abyss could stop your checkmate!' },
      ],
    },
  },

  ice: {
    id: 'ice',
    name: { ar: 'الملك صقيع', en: 'Frost Monarch' },
    title: { ar: 'حاكم الجليد المتجمد', en: 'Sovereign of Eternal Ice' },
    element: { ar: 'جليد', en: 'Ice' },
    cheatName: { ar: 'التجميد الجليدي', en: 'Deep Freeze' },
    cheatShort: {
      ar: 'يجمّد قطعة أو اتنين من قطعك في التلج لعدة أدوار متقدرش تحركهم!',
      en: 'Encases 1–2 of your pieces in solid ice, locking them for turns!',
    },
    cheatDescription: {
      ar: 'بيطلق عاصفة جليدية تجمد قطعة أو قطعتين من قطعك الحيوية جوه قالب تلج شفاف لعدة أدوار، فمتقدرش تحركهم لحد ما التلج يسيح!',
      en: 'Freezes one or two of your active pieces inside solid glacial ice for several turns. Frozen pieces cannot move until they thaw!',
    },
    accentColor: '#69b8f5',
    accentSoft: 'rgba(105, 184, 245, 0.16)',
    boardTint: 'rgba(105, 184, 245, 0.13)',
    badgeIcon: 'ice',
    difficulties: {
      easy: {
        elo: 920,
        aiDepth: 1,
        aiRandomness: 0.34,
        cooldownSec: 46,
        telegraphSec: 3,
        durationSec: 2, // turns
        intensity: 1,
        summary: { ar: 'يجمد قطعة واحدة لدورين كل 46 ثانية', en: 'Freezes 1 piece for 2 turns every 46s' },
      },
      medium: {
        elo: 1300,
        aiDepth: 2,
        aiRandomness: 0.14,
        cooldownSec: 38,
        telegraphSec: 3,
        durationSec: 3, // turns
        intensity: 1,
        summary: { ar: 'يجمد قطعة لـ 3 أدوار كل 38 ثانية', en: 'Freezes 1 piece for 3 turns every 38s' },
      },
      hard: {
        elo: 1650,
        aiDepth: 3,
        aiRandomness: 0.04,
        cooldownSec: 32,
        telegraphSec: 3,
        durationSec: 2, // turns
        intensity: 2,
        summary: { ar: 'يجمد قطعتين لدورين كل 32 ثانية', en: 'Freezes 2 pieces for 2 turns every 32s' },
      },
      nightmare: {
        elo: 2000,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 25,
        telegraphSec: 3,
        durationSec: 3, // turns
        intensity: 2,
        summary: { ar: 'يجمد قطعتين لـ 3 أدوار كل 25 ثانية!', en: 'Freezes 2 pieces for 3 turns every 25s!' },
      },
    },
    dialogue: {
      intro: [
        { ar: 'البرد هنا بيجمد خططك قبل ما تبدأها.', en: 'The cold here freezes your plans before they begin.' },
        { ar: 'حرك قطعك بسرعة... قبل ما تتحول لتماثيل تلج!', en: 'Move fast... before your army becomes ice statues!' },
      ],
      telegraph: [
        { ar: 'درجة الحرارة بتنزل تحت الصفر... استعد للتجميد!', en: 'Temperature plunging below zero... prepare to freeze!' },
      ],
      cheatActivated: [
        { ar: 'تجمّد! خليها مكانها كام دور تتفرج علينا!', en: 'Frozen solid! Let it watch from the ice for a few turns!' },
        { ar: 'الصقيع مسك قطعتك. غير خطتك بقى!', en: 'Frost has claimed your piece. Find another plan!' },
      ],
      cheatBlocked: [
        { ar: 'الدرع كسر الجليد! حرارة غير متوقعة...', en: 'Your shield shattered the ice! Unexpected warmth...' },
      ],
      bossCapture: [
        { ar: 'باردة ونضيفة... زي الجليد.', en: 'Cold and clean... just like winter.' },
      ],
      playerCapture: [
        { ar: 'شعلة صغيرة مش هتدفي البرد اللي جاي.', en: 'A tiny spark cannot thaw the coming blizzard.' },
      ],
      bossWinning: [
        { ar: 'جيشك متجمد ومفيش مخرج.', en: 'Your army is frozen stiff with no escape.' },
      ],
      bossLosing: [
        { ar: 'التلج بيسيح... إزاي بتضغط بالسرعة دي؟!', en: 'The ice is melting... how are you attacking so fast?!' },
      ],
      bossVictory: [
        { ar: 'كش مات... متجمد في مكانه للأبد.', en: 'Checkmate... frozen in place forever.' },
      ],
      playerVictory: [
        { ar: 'كسرت عرش الصقيع! انتصار ناري فعلاً.', en: 'You shattered the Frost Throne! A fiery victory.' },
      ],
    },
  },

  time: {
    id: 'time',
    name: { ar: 'سيد الزمن كرونوس', en: 'Chronos the Warper' },
    title: { ar: 'المتلاعب بالساعة والنقلات', en: 'Master of Stolen Seconds' },
    element: { ar: 'زمن', en: 'Time' },
    cheatName: { ar: 'تلاعب الزمن المزدوج', en: 'Temporal Rewind & Double Turn' },
    cheatShort: {
      ar: 'يرجّع نقلتك لورا ويسرق من ساعتك، وفي الصعب يلعب نقلتين ورا بعض!',
      en: 'Rewinds your move & steals clock time; plays double turns on Hard+!',
    },
    cheatDescription: {
      ar: 'بيكسر قانون الدور والوقت: يقدر يرجّع آخر نقلة ليك لورا ويسرق ثواني من ساعتك لساعته، وفي الصعب والكابوس بيوقف الزمن ويلعب نقلتين متتاليتين!',
      en: 'Breaks the laws of turns and clocks: rewinds your last move while draining seconds from your clock, and on Hard/Nightmare freezes time to take two moves in a row!',
    },
    accentColor: '#d9a441',
    accentSoft: 'rgba(217, 164, 65, 0.17)',
    boardTint: 'rgba(217, 164, 65, 0.12)',
    badgeIcon: 'time',
    difficulties: {
      easy: {
        elo: 960,
        aiDepth: 1,
        aiRandomness: 0.3,
        cooldownSec: 54,
        telegraphSec: 3,
        durationSec: 10, // seconds stolen
        intensity: 1,
        summary: { ar: 'يرجّع نقلة ويسرق 10 ثواني كل 54 ثانية', en: 'Rewinds a move & steals 10s every 54s' },
      },
      medium: {
        elo: 1350,
        aiDepth: 2,
        aiRandomness: 0.12,
        cooldownSec: 44,
        telegraphSec: 3,
        durationSec: 15,
        intensity: 2,
        summary: { ar: 'يرجّع نقلة ويسرق 15 ثانية كل 44 ثانية', en: 'Rewinds a move & steals 15s every 44s' },
      },
      hard: {
        elo: 1700,
        aiDepth: 3,
        aiRandomness: 0.03,
        cooldownSec: 35,
        telegraphSec: 3,
        durationSec: 20,
        intensity: 3,
        summary: {
          ar: 'إرجاع زمن + سرقة 20ث + دور مزدوج بالتبادل كل 35ث',
          en: 'Alternates Rewind (-20s) & Double Turn every 35s',
        },
      },
      nightmare: {
        elo: 2050,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 28,
        telegraphSec: 3,
        durationSec: 25,
        intensity: 4,
        summary: {
          ar: 'إرجاع زمن (-25ث) ودور مزدوج كل 28 ثانية!',
          en: 'Rewind (-25s) & Double Turn every 28s!',
        },
      },
    },
    dialogue: {
      intro: [
        { ar: 'الساعة بتشتغل لصالحي أنا بس... أهلاً في لعبتي!', en: 'The clock only obeys me... welcome to my timeline!' },
        { ar: 'عملت نقلة حلوة؟ ممكن نلغيها كأنها محصلتش!', en: 'Played a brilliant move? I can simply erase it!' },
      ],
      telegraph: [
        { ar: 'تيك تاك... عقارب الساعة بتلف بالعكس دلوقتي!', en: 'Tick tock... the clock hands are spinning backward!' },
      ],
      cheatActivated: [
        { ar: 'الزمن اتكسر! نقلتك اتلغت وساعتك خست!', en: 'Time fractured! Your move is undone and your clock drained!' },
        { ar: 'وقّفت الزمن لحظة... هالعب نقلتين ورا بعض!', en: 'Time frozen! I will take two moves in a row!' },
      ],
      cheatBlocked: [
        { ar: 'إزاي ثبّت الخط الزمني؟! درع مزعج!', en: 'How did you anchor the timeline?! Annoying shield!' },
      ],
      bossCapture: [
        { ar: 'شوفت النقلة دي في المستقبل قبل ما تلعبها.', en: 'I saw that blunder in the future before you played it.' },
      ],
      playerCapture: [
        { ar: 'استمتع بالقطعة دي... ممكن أرجّع الزمن بعد شوية!', en: 'Enjoy that piece... I might rewind it shortly!' },
      ],
      bossWinning: [
        { ar: 'وقتك بيخلص، والمستقبل كله بتاعي.', en: 'Your time is running out, and the future is mine.' },
      ],
      bossLosing: [
        { ar: 'حتى وأنا بلعب بالزمن بتكسبني؟! إيه ده!', en: 'Even while bending time you are beating me?! What?!' },
      ],
      bossVictory: [
        { ar: 'انتهى وقتك... في كل الخطوط الزمنية!', en: 'Out of time... across every timeline!' },
      ],
      playerVictory: [
        { ar: 'كسبتني رغم تلاعب الزمن! أنت فعلاً أسطورة!', en: 'You beat me through time warps! Truly legendary!' },
      ],
    },
  },

  volcano: {
    id: 'volcano',
    name: { ar: 'السلطان لهيب', en: 'Sultan Inferno' },
    title: { ar: 'حارس الحمم والبركان المشتعل', en: 'Warden of Molten Stone' },
    element: { ar: 'بركان', en: 'Volcano' },
    cheatName: { ar: 'ثوران حمم البركان', en: 'Molten Fissure' },
    cheatShort: {
      ar: 'يولّع مربعات في الرقعة بالحمم تمنعك تقف عليها — وفي الصعب يحرق قطعة لو مهربتهاش!',
      en: 'Ignites magma tiles blocking your moves — burns pieces on Hard+ if not moved!',
    },
    cheatDescription: {
      ar: 'بيفجر مربعات من الرقعة بحمم مشتعلة تمنع قطعك من الدخول ليها لمدة 14-20 ثانية. في الصعب والكابوس بيستهدف مربع تحت قطعة من قطعك بتحذير 3 ثواني — لو محركتهاش هتتحرق!',
      en: 'Erupts squares into molten lava that block your pieces for 14–20s. On Hard/Nightmare, also targets a square beneath one of your pieces with a 3s warning — move it or it burns!',
    },
    accentColor: '#e85d2a',
    accentSoft: 'rgba(232, 93, 42, 0.17)',
    boardTint: 'rgba(232, 85, 35, 0.13)',
    badgeIcon: 'volcano',
    difficulties: {
      easy: {
        elo: 940,
        aiDepth: 1,
        aiRandomness: 0.32,
        cooldownSec: 46,
        telegraphSec: 3,
        durationSec: 14,
        intensity: 3,
        summary: { ar: '3 مربعات حمم لمدة 14ث كل 46 ثانية', en: '3 lava tiles for 14s every 46s' },
      },
      medium: {
        elo: 1320,
        aiDepth: 2,
        aiRandomness: 0.14,
        cooldownSec: 38,
        telegraphSec: 3,
        durationSec: 16,
        intensity: 4,
        summary: { ar: '4 مربعات حمم لمدة 16ث كل 38 ثانية', en: '4 lava tiles for 16s every 38s' },
      },
      hard: {
        elo: 1680,
        aiDepth: 3,
        aiRandomness: 0.04,
        cooldownSec: 32,
        telegraphSec: 3,
        durationSec: 18,
        intensity: 5,
        summary: {
          ar: '5 مربعات حمم + استهداف قطعة بالحرق كل 32ث',
          en: '5 lava tiles + piece burn hazard every 32s',
        },
      },
      nightmare: {
        elo: 2020,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 25,
        telegraphSec: 3,
        durationSec: 20,
        intensity: 7,
        summary: {
          ar: '7 مربعات حمم + حرق قطع كل 25 ثانية!',
          en: '7 lava tiles + piece burn hazard every 25s!',
        },
      },
    },
    dialogue: {
      intro: [
        { ar: 'الرقعة دي فوق بركان حي... خلي بالك بتدوس فين!', en: 'This board sits on a live volcano... watch your step!' },
        { ar: 'النار بتحب الشطرنج السريع. هتستحمل الحرارة؟', en: 'Fire favors fast chess. Can you stand the heat?' },
      ],
      telegraph: [
        { ar: 'الأرض بتتشقق! الحمم طالعة حالاً — ابعد قطعك!', en: 'The floor is cracking! Lava erupts now — move your piece!' },
      ],
      cheatActivated: [
        { ar: 'بووووم! الرقعة ولعت — دور على طريق تاني!', en: 'BOOM! The board is ablaze — find another lane!' },
        { ar: 'حمم صافية! مفيش قطعة بيضا تقدر تعدي هنا!', en: 'Pure magma! No white piece dares step there!' },
      ],
      cheatBlocked: [
        { ar: 'طفيت الحمم بالدرع؟! بس البركان لسه بيغلي!', en: 'Quenched my magma with a shield?! The volcano still boils!' },
      ],
      bossCapture: [
        { ar: 'اتحولت لرماد!', en: 'Turned to ash!' },
      ],
      playerCapture: [
        { ar: 'بتلعب بالنار يا بطل!', en: 'You are playing with fire!' },
      ],
      bossWinning: [
        { ar: 'ملِكك محاصر وسط الحمم!', en: 'Your king is cornered by magma!' },
      ],
      bossLosing: [
        { ar: 'مستحيل... النار بتتراجع قدامك!', en: 'Impossible... even the flames retreat before you!' },
      ],
      bossVictory: [
        { ar: 'احترقت الرقعة وسقط الملك! الحرارة غلبتك!', en: 'The board burned and your king fell! Too hot to handle!' },
      ],
      playerVictory: [
        { ar: 'عدّيت وسط النار وكسبتني! احترامي ليك!', en: 'You walked through fire and checkmated me! Respect!' },
      ],
    },
  },

  shadow: {
    id: 'shadow',
    name: { ar: 'شبح السراب', en: 'Phantom Mirage' },
    title: { ar: 'ساحر الخداع والنسخ الوهمية', en: 'Weaver of Illusions & Swaps' },
    element: { ar: 'ظلال', en: 'Shadow' },
    cheatName: { ar: 'نسخ السراب وتبديل الظل', en: 'Shadow Clones & Swap' },
    cheatShort: {
      ar: 'يزرع قطع وهمية تخدعك وتختفي في الدخان لما تضربها، ويبدّل مكان قطعه!',
      en: 'Spawns decoy enemy pieces that vanish when hit, and secretly swaps his pieces!',
    },
    cheatDescription: {
      ar: 'بيخلق نسخ وهمية من قطعه على مربعات فاضية عشان يغريك تتحرك وتضيع دورك على الهواء! وفي المتوسط والأصعب كمان بيبدّل أماكن قطعتين من قطعه في الخفاء!',
      en: 'Conjures spectral decoy pieces on empty squares to bait wasted moves! On Medium and higher, he also secretly swaps the positions of two of his real pieces!',
    },
    accentColor: '#b57edc',
    accentSoft: 'rgba(181, 126, 220, 0.16)',
    boardTint: 'rgba(154, 102, 198, 0.12)',
    badgeIcon: 'shadow',
    difficulties: {
      easy: {
        elo: 920,
        aiDepth: 1,
        aiRandomness: 0.34,
        cooldownSec: 48,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 1,
        summary: { ar: 'نسخة وهمية واحدة (تلميح خفيف) كل 48ث', en: '1 decoy clone (faint shimmer) every 48s' },
      },
      medium: {
        elo: 1320,
        aiDepth: 2,
        aiRandomness: 0.13,
        cooldownSec: 40,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 2,
        summary: { ar: 'نسختين وهميتين + تبديل قطعتين كل 40ث', en: '2 decoy clones + piece swap every 40s' },
      },
      hard: {
        elo: 1680,
        aiDepth: 3,
        aiRandomness: 0.04,
        cooldownSec: 32,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 3,
        summary: { ar: '3 نسخ شبه حقيقية + تبديل قطع كل 32ث', en: '3 near-real clones + piece swap every 32s' },
      },
      nightmare: {
        elo: 2040,
        aiDepth: 3,
        aiRandomness: 0,
        cooldownSec: 25,
        telegraphSec: 3,
        durationSec: 0,
        intensity: 4,
        summary: {
          ar: '3 نسخ مطابقة تماماً + تبديل مخادع كل 25ث!',
          en: '3 indistinguishable clones + swap every 25s!',
        },
      },
    },
    dialogue: {
      intro: [
        { ar: 'متثقش في عينيك... نص القطع اللي قدامك ممكن تكون سراب!', en: 'Do not trust your eyes... half my army could be smoke!' },
        { ar: 'أي وزير فيهم الحقيقي؟ هتعرف لما تلمسه!', en: 'Which queen is real? Only one way to find out!' },
      ],
      telegraph: [
        { ar: 'الدخان بيتجمع... الظلال بتتشكل على الرقعة!', en: 'Smoke is gathering... shadows are taking shape!' },
      ],
      cheatActivated: [
        { ar: 'هاها! فرّق بقى بين الحقيقة والسراب!', en: 'Haha! Tell reality from illusion now!' },
        { ar: 'بدّلت قطعي في لمح البصر... لسه مركز؟', en: 'Swapped my pieces in a blink... still focused?' },
      ],
      cheatBlocked: [
        { ar: 'نور الدرع كشف خدعتي! مش هتتكرر!', en: 'Your shield dispelled my mirage! That will not happen twice!' },
      ],
      bossCapture: [
        { ar: 'كنت باصص على السراب ونسيت الحقيقي!', en: 'You stared at the mirage and missed the real blade!' },
      ],
      playerCapture: [
        { ar: 'دي كانت حقيقية فعلاً... برافو عليك!', en: 'That one was actually real... well spotted!' },
      ],
      bossWinning: [
        { ar: 'الظلال أحاطت بملكك من كل ناحية.', en: 'Shadows surround your king on every side.' },
      ],
      bossLosing: [
        { ar: 'إزاي بتكشف كل الخدع دي؟! عينك صقر!', en: 'How do you see through every illusion?! Eagle eyes!' },
      ],
      bossVictory: [
        { ar: 'ضربت الهوا وسقط ملكك في الفخ!', en: 'You swung at smoke and fell into the trap!' },
      ],
      playerVictory: [
        { ar: 'كسرت السراب كله! الحقيقة انتصرت المرة دي.', en: 'You saw through every mirage! Truth wins today.' },
      ],
    },
  },
};

export const BOSS_ORDER: BossId[] = ['desert', 'water', 'ice', 'time', 'volcano', 'shadow'];

export function pickDialogue(
  boss: BossDefinition,
  key: keyof BossDefinition['dialogue'],
): { ar: string; en: string } {
  const pool = boss.dialogue[key];
  return pool[Math.floor(Math.random() * pool.length)];
}
