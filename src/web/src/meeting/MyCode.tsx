// Own QR code and 6-digit code. The other person scans or reads it to confirm a meeting.
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { fetchMeetingToken, type MeetingToken } from '../api';
import { useT } from '../i18n';

export function MyCode({ onBack }: { onBack: () => void }) {
  const { t } = useT();
  const [token, setToken] = useState<MeetingToken | null>(null);
  const [image, setImage] = useState('');
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now());

  // The code changes every minute, so reload it shortly before it expires.
  useEffect(() => {
    let timer: number;
    const load = () => fetchMeetingToken().then((tk) => {
      setToken(tk);
      timer = window.setTimeout(load, Math.max(5_000, new Date(tk.expiresAt).getTime() - Date.now() - 60_000 + 1_000));
    }).catch(() => setFailed(true));
    load();
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { if (token) QRCode.toDataURL(token.qr, { margin: 1, width: 240 }).then(setImage).catch(() => setFailed(true)); }, [token?.qr]);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  if (failed) return <p className="error" role="alert">{t('error.network')}</p>;
  return (
    <section className="my-code">
      <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
      <h2>{t('meeting.myCode')}</h2>
      <p>{t('meeting.myCodeHint')}</p>
      {image && <img src={image} width={240} height={240} alt={t('meeting.qrAlt')} />}
      {token && (
        <>
          <p className="big-code" aria-label={t('meeting.codeLabel')}>{token.code.slice(0, 3)} {token.code.slice(3)}</p>
          <p className="muted">{t('meeting.codeValid').replace('{s}', String(Math.max(0, Math.round((new Date(token.expiresAt).getTime() - now) / 1000))))}</p>
        </>
      )}
    </section>
  );
}
