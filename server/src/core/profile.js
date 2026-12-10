import { EarshotError } from '../errors.js';

export const SPEECH_MODES = Object.freeze(['screen-reader', 'voice']);
export const VOICE_RATE_RANGE = Object.freeze({ min: 0.5, max: 2 });
export const ALERT_THRESHOLD_RANGE = Object.freeze({ min: 0.5, max: 50 });

export const DEFAULT_PROFILE = Object.freeze({
  speechMode: 'screen-reader',
  voiceRate: 1,
  alertThresholdPct: 3,
});

function inRange(value, { min, max }) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export function validateProfileUpdate(body) {
  const update = {};
  if (body?.speechMode !== undefined) {
    if (!SPEECH_MODES.includes(body.speechMode)) throw invalid('speech mode');
    update.speechMode = body.speechMode;
  }
  if (body?.voiceRate !== undefined) {
    if (!inRange(body.voiceRate, VOICE_RATE_RANGE)) throw invalid('voice speed');
    update.voiceRate = body.voiceRate;
  }
  if (body?.alertThresholdPct !== undefined) {
    if (!inRange(body.alertThresholdPct, ALERT_THRESHOLD_RANGE)) throw invalid('alert threshold');
    update.alertThresholdPct = body.alertThresholdPct;
  }
  return update;
}

function invalid(field) {
  return new EarshotError('command_not_understood', {
    message: `That ${field} is not allowed.`,
    nextAction: 'Choose one of the listed options.',
  });
}

export function publicProfile(wallet, stored) {
  return {
    wallet,
    speechMode: stored?.speechMode ?? DEFAULT_PROFILE.speechMode,
    voiceRate: stored?.voiceRate ?? DEFAULT_PROFILE.voiceRate,
    alertThresholdPct: stored?.alertThresholdPct ?? DEFAULT_PROFILE.alertThresholdPct,
  };
}
