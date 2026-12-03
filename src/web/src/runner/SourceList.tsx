// Shows where a mission's facts come from (#43). Reusable for AI answers (#21) and AI drafts (#41).
import { useEffect, useState } from 'react';
import { fetchSourceLabels } from '../api';
import { useT } from '../i18n';

/** Labels for the given source ids, in order and without duplicates. Unknown ids show as they are. */
export const sourceLabels = (ids: string[], labels: Record<string, string>) =>
  [...new Set(ids)].map((id) => (Object.hasOwn(labels, id) ? labels[id] : id));

// One request per page load: labels change only when make ingest runs.
let cache: Promise<Record<string, string>> | undefined;
// An empty map (make ingest not run yet) or an error is not kept, so the next mission asks again.
export const loadLabels = () => (cache ??= fetchSourceLabels()
  .catch(() => ({}))
  .then((labels) => { if (!Object.keys(labels).length) cache = undefined; return labels; }));

export function SourceList({ ids }: { ids?: string[] }) {
  const { t } = useT();
  const [labels, setLabels] = useState<Record<string, string>>({});
  const hasIds = Boolean(ids?.length); // not [ids]: callers may pass a new array on every render
  useEffect(() => {
    if (!hasIds) return;
    let live = true;
    loadLabels().then((l) => { if (live) setLabels(l); });
    return () => { live = false; };
  }, [hasIds]);

  if (!ids?.length) return null;
  return (
    <p className="sources">
      <span className="sources-label">{t('sources.label')}</span> {sourceLabels(ids, labels).join(' · ')}
    </p>
  );
}
