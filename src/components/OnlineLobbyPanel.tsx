import React, { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Dices,
  LogOut,
  Radio,
  Sparkles,
  Swords,
  UserCheck,
  Users,
  Wifi,
} from 'lucide-react';
import type {
  Language,
  OnlineConnectionStatus,
  OnlineLobbyState,
  OnlineRole,
  OnlineRulesMode,
  PvpPowerId,
} from '../types/game';
import { PVP_POWER_ORDER, PVP_POWERS } from '../data/pvpPowers';
import { generateRoomId, normalizeRoomId } from '../network/onlineTransport';
import { t } from '../data/i18n';
import { PowerAvatar } from './PowerAvatar';

interface Props {
  status: OnlineConnectionStatus;
  role: OnlineRole | null;
  errorMsg: string | null;
  lobby: OnlineLobbyState;
  localName: string;
  lang: Language;
  onChangeLocalName: (name: string) => void;
  onCreateRoom: (roomId: string) => void;
  onJoinRoom: (roomId: string) => void;
  onLeaveRoom: () => void;
  onChangeRulesMode: (rules: OnlineRulesMode) => void;
  onChangeMaxPowers: (count: number) => void;
  onChangeTimeControl: (sec: number) => void;
  onToggleSwapColors: () => void;
  onTogglePower: (powerId: PvpPowerId) => void;
  onSelectAllPowers: () => void;
  onToggleReady: () => void;
  onStartOnlineMatch: () => void;
}

const POWER_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const TIME_OPTIONS = [
  { sec: 300, label: { ar: '5 د', en: '5m' } },
  { sec: 600, label: { ar: '10 د', en: '10m' } },
  { sec: 900, label: { ar: '15 د', en: '15m' } },
];

export const OnlineLobbyPanel: React.FC<Props> = ({
  status,
  role,
  errorMsg,
  lobby,
  localName,
  lang,
  onChangeLocalName,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onChangeRulesMode,
  onChangeMaxPowers,
  onChangeTimeControl,
  onToggleSwapColors,
  onTogglePower,
  onSelectAllPowers,
  onToggleReady,
  onStartOnlineMatch,
}) => {
  const [createIdInput, setCreateIdInput] = useState<string>(() => generateRoomId());
  const [joinIdInput, setJoinIdInput] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const isHost = role === 'host';
  const myPowers = isHost ? lobby.hostPowers : lobby.guestPowers;
  const myReady = isHost ? lobby.hostReady : lobby.guestReady;
  const opponentReady = isHost ? lobby.guestReady : lobby.hostReady;
  const myColor = isHost ? lobby.hostColor : lobby.hostColor === 'w' ? 'b' : 'w';

  const copyRoomId = () => {
    navigator.clipboard?.writeText(lobby.roomId).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  // 1. Not connected / Create or Join Screen
  if (status === 'idle' || status === 'error') {
    return (
      <div className="side-panel online-panel">
        <div className="online-hero">
          <div className="online-hero-icon">
            <Wifi size={24} />
          </div>
          <div>
            <h2 className="boss-showcase-name">{t('onlineTitle', lang)}</h2>
            <p className="boss-showcase-title">{t('onlineSub', lang)}</p>
          </div>
        </div>

        {/* Nickname */}
        <div className="panel-section">
          <label className="section-label">{t('yourNickname', lang)}</label>
          <input
            type="text"
            className="online-input"
            value={localName}
            maxLength={18}
            placeholder={lang === 'ar' ? 'اكتب اسمك...' : 'Enter your name...'}
            onChange={(e) => onChangeLocalName(e.target.value)}
          />
        </div>

        {errorMsg && <div className="online-error-box">{errorMsg}</div>}

        {/* Create Room Box */}
        <div className="online-card-box">
          <div className="section-label">{t('createRoomTitle', lang)}</div>
          <div className="room-input-row" dir="ltr">
            <input
              type="text"
              className="online-input room-id-input"
              value={createIdInput}
              maxLength={16}
              placeholder="ROOM1"
              onChange={(e) => setCreateIdInput(normalizeRoomId(e.target.value))}
            />
            <button
              type="button"
              className="icon-square-btn"
              title={t('randomRoomId', lang)}
              onClick={() => setCreateIdInput(generateRoomId())}
            >
              <Dices size={16} />
            </button>
          </div>
          <button
            type="button"
            className="cta-play-btn"
            onClick={() => onCreateRoom(createIdInput || generateRoomId())}
          >
            <Radio size={18} />
            <span>{t('createRoomBtn', lang)}</span>
          </button>
        </div>

        {/* Join Room Box */}
        <div className="online-card-box">
          <div className="section-label">{t('joinRoomTitle', lang)}</div>
          <input
            type="text"
            dir="ltr"
            className="online-input room-id-input"
            value={joinIdInput}
            maxLength={16}
            placeholder={lang === 'ar' ? 'اكتب كود الروم...' : 'Enter friend Room ID...'}
            onChange={(e) => setJoinIdInput(normalizeRoomId(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && joinIdInput.trim()) {
                onJoinRoom(joinIdInput);
              }
            }}
          />
          <button
            type="button"
            className="secondary-btn join-room-btn"
            disabled={!joinIdInput.trim()}
            onClick={() => onJoinRoom(joinIdInput)}
          >
            <Users size={17} />
            <span>{t('joinRoomBtn', lang)}</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. Waiting / Joining State
  if (status === 'waiting' || status === 'creating' || status === 'joining') {
    return (
      <div className="side-panel online-panel">
        <div className="online-waiting-card">
          <div className="waiting-pulse-ring">
            <Wifi size={28} />
          </div>
          <h2 className="boss-showcase-name">
            {status === 'joining' ? t('joiningRoom', lang) : t('waitingFriend', lang)}
          </h2>
          <p className="boss-showcase-title">
            {status === 'joining' ? t('connectingHint', lang) : t('shareCodeHint', lang)}
          </p>

          <div className="room-code-display" dir="ltr">
            <span className="room-code-val">{lobby.roomId}</span>
            <button type="button" className="copy-code-btn" onClick={copyRoomId}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? t('copiedCode', lang) : t('copyCode', lang)}</span>
            </button>
          </div>
        </div>

        <button type="button" className="secondary-btn" onClick={onLeaveRoom}>
          <LogOut size={16} />
          <span>{t('leaveRoom', lang)}</span>
        </button>
      </div>
    );
  }

  // 3. Connected Room Lobby (Choose Classic vs Powers + Pick 3 Powers + Ready/Start!)
  const powersValid =
    lobby.rulesMode === 'classic' ||
    (lobby.hostPowers.length > 0 && lobby.guestPowers.length > 0);
  const canHostStart = isHost && lobby.guestReady && powersValid;

  return (
    <div className="side-panel online-panel">
      {/* Room Header Strip */}
      <div className="online-room-strip">
        <div className="room-strip-left">
          <span className="connected-dot" />
          <span className="room-strip-id" dir="ltr">
            {lobby.roomId}
          </span>
        </div>
        <button type="button" className="leave-mini-btn" onClick={onLeaveRoom} title={t('leaveRoom', lang)}>
          <LogOut size={14} />
          <span>{t('leaveRoom', lang)}</span>
        </button>
      </div>

      {/* Players Ready Roster */}
      <div className="online-players-row">
        <div className={`online-player-pill ${lobby.hostReady ? 'is-ready' : ''}`}>
          <span className={`color-swatch-dot ${lobby.hostColor === 'w' ? 'sw-w' : 'sw-b'}`} />
          <div className="online-player-info">
            <span className="online-player-name">
              {lobby.hostName} {isHost ? `(${t('youTag', lang)})` : ''}
            </span>
            <span className="online-player-state">
              {lobby.hostReady ? t('readyTag', lang) : t('pickingTag', lang)}
            </span>
          </div>
          {lobby.hostReady && <UserCheck size={15} color="#81b64c" />}
        </div>

        <div className={`online-player-pill ${lobby.guestReady ? 'is-ready' : ''}`}>
          <span className={`color-swatch-dot ${lobby.hostColor === 'w' ? 'sw-b' : 'sw-w'}`} />
          <div className="online-player-info">
            <span className="online-player-name">
              {lobby.guestName} {!isHost ? `(${t('youTag', lang)})` : ''}
            </span>
            <span className="online-player-state">
              {lobby.guestReady ? t('readyTag', lang) : t('pickingTag', lang)}
            </span>
          </div>
          {lobby.guestReady && <UserCheck size={15} color="#81b64c" />}
        </div>
      </div>

      {/* Match Type: Classic vs Powers Mode */}
      <div className="panel-section">
        <div className="section-label">
          {t('onlineMatchType', lang)}
          {!isHost && <span className="host-only-hint"> ({t('hostSetsMode', lang)})</span>}
        </div>
        <div className="shield-mode-grid">
          <button
            type="button"
            disabled={!isHost}
            className={`mode-card ${lobby.rulesMode === 'classic' ? 'is-active' : ''}`}
            onClick={() => onChangeRulesMode('classic')}
          >
            <div className="mode-card-head">
              <Swords size={15} color="#e5e2dc" />
              <span>{t('classicMode', lang)}</span>
            </div>
            <span className="mode-card-sub">{t('classicModeDesc', lang)}</span>
          </button>

          <button
            type="button"
            disabled={!isHost}
            className={`mode-card ${lobby.rulesMode === 'powers' ? 'is-active' : ''}`}
            onClick={() => onChangeRulesMode('powers')}
          >
            <div className="mode-card-head">
              <Sparkles size={15} color="#f5c443" />
              <span>{t('powersMode', lang)}</span>
            </div>
            <span className="mode-card-sub">{t('powersModeDesc', lang)}</span>
          </button>
        </div>
      </div>

      {/* Time Control & Color Swap (Host) */}
      <div className="panel-section compact-row">
        <div className="section-label inline-label">
          <Clock size={13} />
          <span>{t('timeControl', lang)}</span>
        </div>
        <div className="time-pill-group">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.sec}
              type="button"
              disabled={!isHost}
              className={`time-pill ${lobby.timeControlSec === opt.sec ? 'is-active' : ''}`}
              onClick={() => onChangeTimeControl(opt.sec)}
            >
              {opt.label[lang]}
            </button>
          ))}
          {isHost && (
            <button
              type="button"
              className="time-pill"
              onClick={onToggleSwapColors}
              title={t('swapColors', lang)}
            >
              {myColor === 'w' ? '♔' : '♚'}
            </button>
          )}
        </div>
      </div>

      {/* Powers Count (1..6) + Independent PvP Power Picker */}
      {lobby.rulesMode === 'powers' && (
        <>
          <div className="panel-section">
            <div className="section-label">
              {t('powersCountLabel', lang)}
              {!isHost && <span className="host-only-hint"> ({t('hostSetsMode', lang)})</span>}
            </div>
            <div className="power-count-selector" dir="ltr">
              {POWER_COUNT_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  disabled={!isHost}
                  className={`count-pill-btn ${lobby.maxPowersPerPlayer === count ? 'is-active' : ''}`}
                  onClick={() => onChangeMaxPowers(count)}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-section">
            <div className="section-label inline-between">
              <span>
                {lobby.maxPowersPerPlayer === 1
                  ? t('pickYourSinglePower', lang)
                  : t('pickYourPowers', lang)}
              </span>
              <div className="power-picker-actions">
                {lobby.maxPowersPerPlayer === PVP_POWER_ORDER.length &&
                  myPowers.length < lobby.maxPowersPerPlayer && (
                    <button
                      type="button"
                      className="select-all-mini-btn"
                      onClick={onSelectAllPowers}
                    >
                      {t('selectAllPowers', lang)}
                    </button>
                  )}
                <span className="power-count-pill" dir="ltr">
                  {myPowers.length} / {lobby.maxPowersPerPlayer}
                </span>
              </div>
            </div>
            <div className="pvp-power-picker-grid">
              {PVP_POWER_ORDER.map((pid) => {
                const def = PVP_POWERS[pid];
                const picked = myPowers.includes(pid);
                const limitReached =
                  lobby.maxPowersPerPlayer > 1 &&
                  !picked &&
                  myPowers.length >= lobby.maxPowersPerPlayer;
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={limitReached}
                    className={`pvp-pick-card ${picked ? 'is-picked' : ''}`}
                    style={{ '--power-accent': def.accentColor } as React.CSSProperties}
                    onClick={() => onTogglePower(pid)}
                    title={def.shortDesc[lang]}
                  >
                    <PowerAvatar powerId={pid} size={34} mood={picked ? 'cheating' : 'neutral'} rounded={7} />
                    <div className="pvp-pick-meta">
                      <span className="pvp-pick-name">{def.name[lang]}</span>
                      <span className="pvp-pick-desc">{def.shortDesc[lang]}</span>
                    </div>
                    <div className="pvp-pick-end">
                      <span className="pvp-pick-uses" dir="ltr">
                        ×{def.maxUses}
                      </span>
                      {picked && (
                        <span className="pvp-pick-check" aria-hidden="true">
                          <Check size={12} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Ready / Launch Actions */}
      <div className="online-cta-stack">
        {isHost ? (
          <button
            type="button"
            className="cta-play-btn"
            disabled={!canHostStart}
            onClick={onStartOnlineMatch}
          >
            <Swords size={18} />
            <span>
              {!opponentReady
                ? t('waitingGuestReady', lang)
                : !powersValid
                ? t('pickAtLeastOnePower', lang)
                : t('startOnlineMatch', lang)}
            </span>
          </button>
        ) : (
          <button
            type="button"
            className={`cta-play-btn ${myReady ? 'is-ready-active' : ''}`}
            disabled={lobby.rulesMode === 'powers' && myPowers.length === 0}
            onClick={onToggleReady}
          >
            <UserCheck size={18} />
            <span>{myReady ? t('readyWaitingHost', lang) : t('markReadyBtn', lang)}</span>
          </button>
        )}
      </div>
    </div>
  );
};
