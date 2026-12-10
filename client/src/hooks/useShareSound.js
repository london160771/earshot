import { useCallback } from 'react';
import { buildCoverCard, shareFileName } from '../core/share/coverCard.js';
import { SHARE } from '../core/share/config.js';
import { renderMelody } from '../core/share/renderMelody.js';
import { encodeWav } from '../core/share/wav.js';
import { sonify } from '../core/sonify/sonify.js';
import { drawCoverCard } from '../share/coverImage.js';
import { downloadBlob } from '../share/download.js';

const NOTHING_TO_SHARE = 'Play a chart first, then save its sound.';
const NO_IMAGE = 'This browser cannot draw the cover card. The sound file still works.';

export function useShareSound({ shareable, announce }) {
  const saveSound = useCallback(() => {
    if (!shareable) return announce(NOTHING_TO_SHARE);
    const samples = renderMelody(sonify(shareable.points), SHARE.sampleRate);
    const blob = new Blob([encodeWav(samples, SHARE.sampleRate)], { type: 'audio/wav' });
    const fileName = shareFileName(shareable.name, shareable.range, 'wav');
    downloadBlob(blob, fileName);
    announce(`Saved the ${shareable.name} sound as ${fileName}.`);
  }, [shareable, announce]);

  const saveCover = useCallback(async () => {
    if (!shareable) return announce(NOTHING_TO_SHARE);
    const blob = await drawCoverCard(buildCoverCard(shareable));
    if (!blob) return announce(NO_IMAGE, { assertive: true });
    const fileName = shareFileName(shareable.name, shareable.range, 'png');
    downloadBlob(blob, fileName);
    announce(`Saved the ${shareable.name} cover card as ${fileName}.`);
  }, [shareable, announce]);

  return { saveSound, saveCover };
}
