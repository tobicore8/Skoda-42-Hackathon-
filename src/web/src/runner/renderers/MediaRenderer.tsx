import { useRef, useState } from 'react';
import { useT } from '../../i18n';
import type { L10n } from '../../../../shared/types';
import type { RendererProps } from '../pick';

const EMBED = /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/;

/** Video (file or embed URL) and podcast (audio) with a transcript toggle. Completes when playback ends. */
function Media({ mission, onComplete }: RendererProps) {
  const { t, l10n } = useT();
  const [showTranscript, setShowTranscript] = useState(false);
  const finished = useRef(false);
  const { src, transcript } = mission.config as { src: string; transcript?: L10n };
  const title = l10n(mission.title);
  const ended = () => {
    if (finished.current) return;
    finished.current = true;
    onComplete({});
  };

  return (
    <div className="media">
      {mission.type === 'podcast' && <audio controls src={src} onEnded={ended} aria-label={title} />}
      {mission.type === 'video' && (EMBED.test(src)
        ? <iframe src={src} title={title} allowFullScreen />
        : <video controls src={src} onEnded={ended} aria-label={title} />)}
      {transcript && (
        <>
          <button type="button" className="button secondary small" aria-expanded={showTranscript} onClick={() => setShowTranscript((v) => !v)}>
            {t(showTranscript ? 'media.hideTranscript' : 'media.showTranscript')}
          </button>
          {showTranscript && <p className="transcript">{l10n(transcript)}</p>}
        </>
      )}
      <button type="button" className="button" onClick={ended}>{t('runner.markDone')}</button>
    </div>
  );
}

export const VideoRenderer = (props: RendererProps<'video'>) => <Media {...(props as RendererProps)} />;
export const PodcastRenderer = (props: RendererProps<'podcast'>) => <Media {...(props as RendererProps)} />;
