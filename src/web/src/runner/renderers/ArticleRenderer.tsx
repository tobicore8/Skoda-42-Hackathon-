import { useEffect, useRef } from 'react';
import { useT } from '../../i18n';
import { Markdown } from '../markdown';
import type { RendererProps } from '../pick';

/** Completes when the leader scrolls to the end. 'Mark as done' is always there as well. */
export function ArticleRenderer({ mission, onComplete }: RendererProps<'article'>) {
  const { t, l10n } = useT();
  const end = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  const done = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (done.current) return;
      done.current = true;
      onComplete({});
    };
    const onScroll = () => { scrolled.current = true; };
    window.addEventListener('scroll', onScroll, { passive: true });
    // Only after a real scroll: a short article that fits on screen must not complete itself.
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && scrolled.current) finish();
    });
    if (end.current) observer?.observe(end.current);
    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [onComplete]);

  return (
    <article className="article">
      <Markdown source={l10n(mission.config.body)} />
      <div ref={end} />
      <button type="button" className="button" onClick={() => { done.current = true; onComplete({}); }}>{t('runner.markDone')}</button>
    </article>
  );
}
