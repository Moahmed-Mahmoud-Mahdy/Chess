import React, { useMemo, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Download,
  Globe,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import type {
  BoardTheme,
  BoardThemeId,
  BossId,
  Language,
  ProgressMap,
} from '../types/game';
import { BOARD_THEMES, BOSSES, BOSS_ORDER } from '../data/bosses';
import { PVP_POWER_ORDER, PVP_POWERS } from '../data/pvpPowers';
import { t } from '../data/i18n';
import { BossAvatar } from './BossAvatar';
import { PowerAvatar } from './PowerAvatar';
import { ChessPieceSvg } from './ChessPieceSvg';
import { SandstormCanvas } from './SandstormCanvas';

interface Props {
  lang: Language;
  soundEnabled: boolean;
  boardTheme: BoardTheme;
  boardThemeId: BoardThemeId;
  progress: ProgressMap;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onToggleLang: () => void;
  onToggleSound: () => void;
  onSelectBoardTheme: (id: BoardThemeId) => void;
  onEnterBossArena: (bossId?: BossId) => void;
  onEnterOnline: () => void;
  onEnterLocal2P: () => void;
  onEnterCompendium: () => void;
}

interface DemoPiece {
  type: PieceSymbol;
  color: Color;
}

// Curated authentic mid-game tactical 6x6 showcase window (c2..h7) for crisp hero legibility
const SHOWCASE_PIECES: Record<string, DemoPiece> = {
  '0-1': { type: 'r', color: 'b' },
  '0-4': { type: 'k', color: 'b' },
  '1-0': { type: 'p', color: 'b' },
  '1-2': { type: 'q', color: 'b' },
  '1-4': { type: 'p', color: 'b' },
  '1-5': { type: 'p', color: 'b' },
  '2-3': { type: 'n', color: 'b' },
  '3-1': { type: 'b', color: 'w' },
  '3-2': { type: 'p', color: 'w' },
  '3-4': { type: 'n', color: 'w' },
  '4-0': { type: 'p', color: 'w' },
  '4-3': { type: 'q', color: 'w' },
  '4-5': { type: 'p', color: 'w' },
  '5-1': { type: 'r', color: 'w' },
  '5-4': { type: 'k', color: 'w' },
};

export const HomeLandingPage: React.FC<Props> = ({
  lang,
  soundEnabled,
  boardTheme,
  boardThemeId,
  progress,
  canInstallPwa,
  onInstallPwa,
  onToggleLang,
  onToggleSound,
  onSelectBoardTheme,
  onEnterBossArena,
  onEnterOnline,
  onEnterLocal2P,
  onEnterCompendium,
}) => {
  const [featuredBossId, setFeaturedBossId] = useState<BossId>('desert');
  const featuredBoss = BOSSES[featuredBossId];
  const isRtl = lang === 'ar';
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  // Compute real player progress from localStorage (zero fake numbers!)
  const trophyStats = useMemo(() => {
    let pureCrowns = 0;
    let totalCleared = 0;
    for (const id of BOSS_ORDER) {
      const rec = progress[id];
      if (!rec) continue;
      for (const tier of Object.values(rec)) {
        if (tier?.pureCleared) {
          pureCrowns += 1;
          totalCleared += 1;
        } else if (tier?.shieldCleared) {
          totalCleared += 1;
        }
      }
    }
    return { pureCrowns, totalCleared, maxTotal: BOSS_ORDER.length * 4 };
  }, [progress]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="home-page">
      {/* ==================== 1. CLEAN TOP NAVIGATION BAR ==================== */}
      <header className="home-header">
        <div className="home-header-inner">
          <div className="home-brand">
            <div className="brand-mark">
              <Crown size={21} />
            </div>
            <div className="brand-text">
              <span className="brand-name">{t('brandTitle', lang)}</span>
              <span className="brand-sub">{t('brandSub', lang)}</span>
            </div>
          </div>

          <nav className="home-nav-links" aria-label="Landing Navigation">
            <button type="button" className="home-nav-link" onClick={() => scrollToSection('home-modes')}>
              {t('homeNavModes', lang)}
            </button>
            <button type="button" className="home-nav-link" onClick={() => scrollToSection('home-bosses')}>
              {t('homeNavBosses', lang)}
            </button>
            <button type="button" className="home-nav-link" onClick={() => scrollToSection('home-powers')}>
              {t('homeNavPowers', lang)}
            </button>
          </nav>

          <div className="home-header-actions">
            {canInstallPwa && onInstallPwa && (
              <button
                type="button"
                className="home-install-pill"
                onClick={onInstallPwa}
                title={t('pwaInstallShort', lang)}
              >
                <Download size={15} />
                <span>{t('pwaInstallBtn', lang)}</span>
              </button>
            )}
            <button
              type="button"
              className="home-icon-util"
              onClick={onToggleSound}
              title={soundEnabled ? t('soundOn', lang) : t('soundOff', lang)}
              aria-label={soundEnabled ? t('soundOn', lang) : t('soundOff', lang)}
            >
              {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              type="button"
              className="home-lang-pill"
              onClick={onToggleLang}
            >
              <Globe size={15} />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
            <button
              type="button"
              className="home-header-play"
              onClick={() => onEnterBossArena(featuredBossId)}
            >
              <Swords size={15} />
              <span>{t('homePlayNow', lang)}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="home-main">
        {/* ==================== 2. ASYMMETRIC EDITORIAL HERO ==================== */}
        <section className="home-hero">
          <div className="home-hero-copy">
            <div className="home-kicker">
              <span className="home-kicker-dot" />
              <span>{t('homeHeroKicker', lang)}</span>
            </div>

            <h1 className="home-hero-title">{t('homeHeroTitle', lang)}</h1>
            <p className="home-hero-sub">{t('homeHeroSub', lang)}</p>

            {/* Primary Dominant CTA + Subordinate Secondary Entry */}
            <div className="home-cta-group">
              <button
                type="button"
                className="home-cta-primary"
                onClick={() => onEnterBossArena(featuredBossId)}
              >
                <Swords size={20} />
                <span>{t('homePrimaryCta', lang)}</span>
                <DirArrow size={18} />
              </button>

              <button
                type="button"
                className="home-cta-secondary"
                onClick={onEnterOnline}
              >
                <Wifi size={18} />
                <span>{t('homeSecondaryCta', lang)}</span>
              </button>
            </div>

            <button
              type="button"
              className="home-text-link"
              onClick={onEnterLocal2P}
            >
              <Users size={15} />
              <span>{t('homeLocalLink', lang)}</span>
              <DirArrow size={14} />
            </button>

            {/* Truthful Game Facts Bar */}
            <div className="home-facts-row">
              <span className="home-fact-item">
                <Crown size={14} color="#f5c443" />
                {t('homeFactBosses', lang)}
              </span>
              <span className="home-fact-sep" aria-hidden="true">·</span>
              <span className="home-fact-item">
                <Sparkles size={14} color="#81b64c" />
                {t('homeFactPowers', lang)}
              </span>
              <span className="home-fact-sep" aria-hidden="true">·</span>
              <span className="home-fact-item">
                <Shield size={14} color="#2dd4bf" />
                {t('homeFactTiers', lang)}
              </span>
            </div>
          </div>

          {/* SIGNATURE DETAIL: Live Interactive Neo Board & Boss Cheat Showcase */}
          <div
            className="home-hero-stage"
            style={
              {
                '--stage-accent': featuredBoss.accentColor,
                '--stage-soft': featuredBoss.accentSoft,
              } as React.CSSProperties
            }
          >
            {/* Top Boss Dialogue Header (authentic Chess.com white speech bubble) */}
            <div className="home-stage-boss-row">
              <BossAvatar bossId={featuredBossId} size={62} mood="cheating" rounded={12} />
              <div className="speech-bubble chesscom-bubble home-stage-bubble">
                <div className="speech-author" style={{ color: '#2b2824' }}>
                  <span>{featuredBoss.name[lang]}</span>
                  <span
                    className="home-stage-cheat-chip"
                    style={{ background: featuredBoss.accentSoft, color: '#2b2824', borderColor: featuredBoss.accentColor }}
                  >
                    {featuredBoss.cheatName[lang]}
                  </span>
                </div>
                <p className="speech-text">{featuredBoss.dialogue.intro[0][lang]}</p>
              </div>
            </div>

            {/* Live 6x6 Interactive Mini Chessboard with Active Boss Cheat Preview */}
            <div className="home-showcase-board-wrap">
              <div className="home-showcase-board" dir="ltr">
                {Array.from({ length: 6 }).map((_, r) =>
                  Array.from({ length: 6 }).map((__, c) => {
                    const key = `${r}-${c}`;
                    const isLight = (r + c) % 2 === 0;
                    const piece = SHOWCASE_PIECES[key];
                    const isHighlight = key === '4-3' || key === '3-4';
                    const bg = isHighlight
                      ? isLight
                        ? boardTheme.highlightLight
                        : boardTheme.highlightDark
                      : isLight
                      ? boardTheme.light
                      : boardTheme.dark;

                    // Live boss-specific visual preview on the board!
                    const isSandCovered = featuredBossId === 'desert' && r < 3;
                    const isWaterTarget = featuredBossId === 'water' && key === '3-4';
                    const isIceTarget = featuredBossId === 'ice' && key === '4-3';
                    const isLavaTile =
                      featuredBossId === 'volcano' && (key === '2-2' || key === '2-4' || key === '3-3');
                    const isMirageClone = featuredBossId === 'shadow' && (key === '2-1' || key === '2-5');

                    return (
                      <div
                        key={key}
                        className="home-demo-sq"
                        style={{ backgroundColor: bg }}
                      >
                        {isLavaTile && (
                          <div className="sq-lava-tile">
                            <span className="lava-timer">18s</span>
                          </div>
                        )}

                        {piece && !isSandCovered && (
                          <div className="piece-wrap">
                            <ChessPieceSvg type={piece.type} color={piece.color} className="piece-svg" />
                          </div>
                        )}

                        {isMirageClone && (
                          <div className="piece-wrap phantom-clone" style={{ opacity: 0.78 }}>
                            <ChessPieceSvg type="q" color="b" className="piece-svg" />
                          </div>
                        )}

                        {isWaterTarget && (
                          <div className="sq-telegraph-water">
                            <div className="whirlpool-ring" />
                          </div>
                        )}

                        {isIceTarget && (
                          <div className="sq-frozen-overlay">
                            <span className="frozen-badge">❄️ 2</span>
                          </div>
                        )}
                      </div>
                    );
                  }),
                )}

                {/* Living 60fps Desert Sandstorm Preview over Top Half */}
                {featuredBossId === 'desert' && (
                  <SandstormCanvas
                    active
                    rowsCovered={4}
                    coverBottom={false}
                    secondsLeft={30}
                    badgeLabel={featuredBoss.cheatName[lang]}
                  />
                )}

                {/* Chronos Time Warp Ring Preview */}
                {featuredBossId === 'time' && (
                  <div className="board-time-overlay">
                    <div className="time-ring" />
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Boss Selector Dock + Quick Challenge CTA */}
            <div className="home-stage-footer">
              <div className="home-stage-picker-row">
                {BOSS_ORDER.map((id) => {
                  const b = BOSSES[id];
                  const active = id === featuredBossId;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`home-mini-boss-btn ${active ? 'is-active' : ''}`}
                      style={{ '--boss-accent': b.accentColor } as React.CSSProperties}
                      onClick={() => setFeaturedBossId(id)}
                      title={`${b.name[lang]} — ${b.cheatName[lang]}`}
                    >
                      <BossAvatar bossId={id} size={40} mood={active ? 'cheating' : 'neutral'} rounded={8} />
                    </button>
                  );
                })}
              </div>

              <div className="home-stage-caption-row">
                <span className="home-stage-hint">{t('homePreviewTapHint', lang)}</span>
                <button
                  type="button"
                  className="home-stage-go-btn"
                  onClick={() => onEnterBossArena(featuredBossId)}
                >
                  <span>
                    {t('homeChallengeSelected', lang)} {featuredBoss.name[lang]}
                  </span>
                  <DirArrow size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. PICK YOUR ARENA (ASYMMETRIC SPLIT) ==================== */}
        <section id="home-modes" className="home-section">
          <div className="home-section-head">
            <h2 className="home-section-title">{t('homeModesTitle', lang)}</h2>
            <p className="home-section-sub">{t('homeModesSub', lang)}</p>
          </div>

          <div className="home-modes-grid">
            {/* Primary Featured Arena Card: Bosses */}
            <div className="home-mode-featured is-boss-mode">
              <div className="home-mode-top">
                <span className="home-mode-tag tag-green">
                  <Swords size={14} />
                  {t('navBosses', lang)}
                </span>
                <span className="home-mode-elo" dir="ltr">
                  700 – 2100 ELO
                </span>
              </div>
              <h3 className="home-mode-title">{t('homeModeBossTitle', lang)}</h3>
              <p className="home-mode-desc">{t('homeModeBossDesc', lang)}</p>
              <div className="home-mode-avatar-strip">
                {BOSS_ORDER.map((id) => (
                  <BossAvatar key={id} bossId={id} size={38} rounded={8} />
                ))}
              </div>
              <button
                type="button"
                className="home-mode-cta-green"
                onClick={() => onEnterBossArena(featuredBossId)}
              >
                <span>{t('homeModeBossAction', lang)}</span>
                <DirArrow size={17} />
              </button>
            </div>

            {/* Secondary Featured Arena Card: Online PvP Rooms */}
            <div className="home-mode-featured is-online-mode">
              <div className="home-mode-top">
                <span className="home-mode-tag tag-gold">
                  <Wifi size={14} />
                  {t('navOnline', lang)}
                </span>
                <span className="home-mode-elo" dir="ltr">
                  ROOM ID · 1–9 POWERS
                </span>
              </div>
              <h3 className="home-mode-title">{t('homeModeOnlineTitle', lang)}</h3>
              <p className="home-mode-desc">{t('homeModeOnlineDesc', lang)}</p>
              <div className="home-mode-avatar-strip">
                {(['water', 'ice', 'lightning', 'shield', 'trap', 'volcano'] as const).map((pid) => (
                  <PowerAvatar key={pid} powerId={pid} size={38} rounded={8} />
                ))}
              </div>
              <button
                type="button"
                className="home-mode-cta-outline"
                onClick={onEnterOnline}
              >
                <span>{t('homeModeOnlineAction', lang)}</span>
                <DirArrow size={17} />
              </button>
            </div>
          </div>

          {/* Compact Utility Strip: Pass & Play + Live Saved Trophy Progress */}
          <div className="home-submodes-strip">
            <button type="button" className="home-submode-row" onClick={onEnterLocal2P}>
              <div className="home-submode-icon icon-local">
                <Users size={20} />
              </div>
              <div className="home-submode-text">
                <strong>{t('homeModeLocalTitle', lang)}</strong>
                <span>{t('homeModeLocalDesc', lang)}</span>
              </div>
              <DirArrow size={18} className="home-submode-arrow" />
            </button>

            <button type="button" className="home-submode-row" onClick={onEnterCompendium}>
              <div className="home-submode-icon icon-trophy">
                <Trophy size={20} />
              </div>
              <div className="home-submode-text">
                <strong>{t('homeModeTrophyTitle', lang)}</strong>
                <span>
                  {t('homeModeTrophyProgress', lang)}:{' '}
                  <b dir="ltr">
                    {trophyStats.totalCleared}/{trophyStats.maxTotal}
                  </b>
                  {trophyStats.pureCrowns > 0 && (
                    <>
                      {' '}· <Crown size={12} color="#f5c443" style={{ verticalAlign: 'middle' }} />{' '}
                      <b dir="ltr">{trophyStats.pureCrowns}</b>
                    </>
                  )}
                </span>
              </div>
              <DirArrow size={18} className="home-submode-arrow" />
            </button>
          </div>
        </section>

        {/* ==================== 4. THE 6 CHEATING BOSSES GALLERY ==================== */}
        <section id="home-bosses" className="home-section">
          <div className="home-section-head">
            <h2 className="home-section-title">{t('homeRosterTitle', lang)}</h2>
            <p className="home-section-sub">{t('homeRosterSub', lang)}</p>
          </div>

          <div className="home-boss-gallery">
            {BOSS_ORDER.map((id) => {
              const boss = BOSSES[id];
              const rec = progress[id];
              const cleared = rec
                ? Object.values(rec).filter((v) => v?.pureCleared || v?.shieldCleared).length
                : 0;
              const hasPure = rec ? Object.values(rec).some((v) => v?.pureCleared) : false;

              return (
                <article
                  key={id}
                  className="home-boss-card"
                  style={
                    {
                      '--boss-accent': boss.accentColor,
                      '--boss-soft': boss.accentSoft,
                    } as React.CSSProperties
                  }
                >
                  <div className="home-boss-card-head">
                    <BossAvatar bossId={id} size={64} mood="neutral" rounded={12} />
                    <div className="home-boss-card-meta">
                      <div className="home-boss-name-line">
                        <h3>{boss.name[lang]}</h3>
                        <span
                          className="elem-tag"
                          style={{ background: boss.accentSoft, color: boss.accentColor }}
                        >
                          {boss.element[lang]}
                        </span>
                      </div>
                      <span className="home-boss-cheat-name">{boss.cheatName[lang]}</span>
                      {cleared > 0 && (
                        <span className="home-boss-cleared-pill" dir="ltr">
                          {hasPure ? <Crown size={11} color="#f5c443" /> : <Star size={11} color="#cfd6de" />}
                          {cleared}/4
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="home-boss-card-desc">{boss.cheatShort[lang]}</p>
                  <button
                    type="button"
                    className="home-boss-card-btn"
                    onClick={() => onEnterBossArena(id)}
                  >
                    <Swords size={15} />
                    <span>{t('challengeNow', lang)}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* ==================== 5. THE 9 ONLINE PVP POWERS ARSENAL ==================== */}
        <section id="home-powers" className="home-section">
          <div className="home-section-head">
            <h2 className="home-section-title">{t('homePowersTitle', lang)}</h2>
            <p className="home-section-sub">{t('homePowersSub', lang)}</p>
          </div>

          <div className="home-powers-grid">
            {PVP_POWER_ORDER.map((pid) => {
              const def = PVP_POWERS[pid];
              return (
                <div
                  key={pid}
                  className="home-power-item"
                  style={{ '--power-accent': def.accentColor } as React.CSSProperties}
                >
                  <PowerAvatar powerId={pid} size={46} mood="cheating" rounded={10} />
                  <div className="home-power-info">
                    <div className="home-power-top">
                      <h4>{def.name[lang]}</h4>
                      <span className="home-power-uses" dir="ltr">
                        ×{def.maxUses}
                      </span>
                    </div>
                    <p>{def.shortDesc[lang]}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="home-powers-cta-wrap">
            <button type="button" className="home-cta-primary" onClick={onEnterOnline}>
              <Wifi size={19} />
              <span>{t('homePowersCta', lang)}</span>
              <DirArrow size={17} />
            </button>
          </div>
        </section>
      </main>

      {/* ==================== 6. FOOTER WITH LIVE BOARD THEME PICKER ==================== */}
      <footer className="home-footer">
        <div className="home-footer-inner">
          <div className="home-footer-theme">
            <span>{t('homeFooterNote', lang)}</span>
            <div className="theme-swatch-row">
              {BOARD_THEMES.map((bt) => (
                <button
                  key={bt.id}
                  type="button"
                  title={bt.name[lang]}
                  className={`theme-swatch ${boardThemeId === bt.id ? 'is-active' : ''}`}
                  onClick={() => onSelectBoardTheme(bt.id)}
                  style={{
                    background: `linear-gradient(135deg, ${bt.light} 50%, ${bt.dark} 50%)`,
                  }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            className="home-header-play"
            onClick={() => onEnterBossArena(featuredBossId)}
          >
            <Swords size={15} />
            <span>{t('homePlayNow', lang)}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
