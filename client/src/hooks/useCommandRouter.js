import { useCallback } from 'react';
import { spokenError } from '../core/errorEnvelope.js';
import { lowConfidencePrompt, parseCommand } from '../core/parser/parseCommand.js';
import { SPEECH_MODES } from '../core/speechModes.js';
import { tokenName } from '../core/summary/speakable.js';
import { describeChoices, findHolding } from '../core/tokens.js';
import { stepRate } from './useVoiceRate.js';
import { resolveToken } from './resolveToken.js';

const NOT_UNDERSTOOD = "I didn't get that. Say help.";
const NOTHING_TO_CONFIRM = 'There is nothing to confirm right now.';
const SCREEN_READER_RATE = 'In screen reader mode, your screen reader sets the speed.';
const CAR_PATH = '/car';
const LISTEN_PATH = '/';
const NOTHING_TO_CHOOSE = 'There is nothing to choose right now.';
export function useCommandRouter({
  app,
  announce,
  stop,
  lastSaid,
  openHelp,
  navigate,
  goToListening,
  goToTrading,
  goToMarkets,
  rate,
  setRate,
}) {
  const wallet = app.listening.wallet;

  const watchCommand = useCallback(
    async (intent, query) => {
      if (intent === 'watch.remove') {
        const item = findHolding(app.watchlist.items, query);
        if (!item) return announce(`You are not watching ${query.toUpperCase()}.`);
        return app.watchlist.remove(item, tokenName(item));
      }
      const result = await resolveToken(query, wallet?.holdings ?? []);
      if (result.status === 'many')
        return announce(describeChoices(result.query, result.candidates));
      return app.watchlist.add(result.token);
    },
    [app.watchlist, wallet, announce],
  );

  const changeRate = useCallback(
    (direction) => {
      if (app.mode === SPEECH_MODES.SCREEN_READER) return announce(SCREEN_READER_RATE);
      const next = stepRate(rate, direction);
      setRate(next);
      app.saveProfile({ voiceRate: next });
      announce(direction > 0 ? 'Speaking faster.' : 'Speaking slower.');
    },
    [app, rate, setRate, announce],
  );

  const dispatch = useCallback(
    async ({ intent, slots }) => {
      switch (intent) {
        case 'wallet.read':
          goToListening();
          return slots.token ? app.hearToken(slots.token) : app.hearCurrent();
        case 'chart.play':
        case 'chart.compare':
          goToListening();
          return app.chart.play({
            tokenText: slots.token,
            compareText: slots.compareWith,
            range: slots.range,
          });
        case 'watch.add':
        case 'watch.remove':
          return watchCommand(intent, slots.token);
        case 'alerts.toggle':
          return app.alerts.toggle(slots.on);
        case 'radio.toggle':
          return slots.on ? app.radio.start(slots.mode) : app.radio.stop();
        case 'swap.start':
          goToTrading();
          return app.trade.start('swap', slots);
        case 'order.create':
          goToTrading();
          return app.trade.start('order', slots);
        case 'order.cancel':
          goToTrading();
          return app.trade.start('cancelOrder', slots);
        case 'order.list':
          return app.orders.hear();
        case 'ask.ranking':
        case 'ask.largest':
        case 'ask.swaps':
        case 'ask.unknown':
          return app.ask.answer(intent, slots);
        case 'pools.toggle':
          return app.newPools.setRadar(slots.on);
        case 'pools.read':
          return app.newPools.hear();
        case 'share.sound':
          return app.chart.saveSound();
        case 'share.cover':
          return app.chart.saveCover();
        case 'brief.play':
          goToListening();
          return app.brief.play();
        case 'rwa.list':
          goToMarkets();
          return app.rwa.hearAll();
        case 'rwa.check':
          goToMarkets();
          return app.rwa.hearOne(slots.token);
        case 'car.toggle':
          return navigate(slots.on ? CAR_PATH : LISTEN_PATH);
        case 'control.repeat':
          return announce(lastSaid || 'Nothing to repeat yet.');
        case 'control.slower':
          return changeRate(-1);
        case 'control.faster':
          return changeRate(1);
        case 'control.stop':
          stop();
          return app.chart.stop();
        case 'control.cancel':
          stop();
          app.chart.stop();
          if (app.trade.cancel()) return;
          return announce('Cancelled. Nothing was sent.');
        case 'control.confirm':
          return app.trade.confirm() || announce(NOTHING_TO_CONFIRM);
        case 'control.choose':
          return app.trade.choose(slots.index) || announce(NOTHING_TO_CHOOSE);
        case 'control.help':
          return openHelp();
        default:
          return announce(NOT_UNDERSTOOD);
      }
    },
    [
      app,
      announce,
      stop,
      lastSaid,
      openHelp,
      navigate,
      goToListening,
      goToTrading,
      goToMarkets,
      watchCommand,
      changeRate,
    ],
  );

  return useCallback(
    async (text, { confidence = 1 } = {}) => {
      const parsed = parseCommand(text, { confidence });
      if (parsed.status === 'not_understood') return announce(NOT_UNDERSTOOD);
      if (parsed.status === 'ask') return announce(parsed.prompt);
      if (parsed.status === 'low_confidence') return announce(lowConfidencePrompt(parsed.heard));
      try {
        await dispatch(parsed);
      } catch (err) {
        announce(err?.envelope ? spokenError(err.envelope) : 'Something went wrong. Try again.', {
          assertive: true,
        });
      }
    },
    [dispatch, announce],
  );
}
