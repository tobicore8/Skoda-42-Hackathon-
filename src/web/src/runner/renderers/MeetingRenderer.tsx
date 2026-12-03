import { useRef, useState, type FormEvent } from 'react';
import { verifyMeeting } from '../../api';
import { SuccessCheck, useShake } from '../../components/Motion';
import { useT } from '../../i18n';
import { QrScanner } from '../../meeting/QrScanner';
import { useJourneyId } from '../context';
import type { RendererProps } from '../pick';

type Step = 'plan' | 'scan' | 'code' | 'done';

/** Instruction and talking points, then the other person is confirmed by QR scan or a 6-digit code. */
export function MeetingRenderer({ mission, onComplete }: RendererProps<'meeting'>) {
  const { t, l10n } = useT();
  const journeyId = useJourneyId();
  const [step, setStep] = useState<Step>('plan');
  const [code, setCode] = useState('');
  const [error, setError] = useState<'wrong' | 'camera' | null>(null);
  const [who, setWho] = useState('');
  const [shake, playShake] = useShake();
  const busy = useRef(false);

  async function check(body: { scanned: string } | { code: string }) {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      const result = await verifyMeeting({ journeyId, missionId: mission.id, ...body });
      setWho(result.with);
      setStep('done');
    } catch {
      setError('wrong');
      playShake();
      busy.current = false;
    }
  }

  const submitCode = (e: FormEvent) => { e.preventDefault(); void check({ code: code.replace(/\s/g, '') }); };

  return (
    <div className="meeting">
      <p>{l10n(mission.config.instruction)}</p>
      <ul>{mission.config.talkingPoints.map((p, i) => <li key={i}>{l10n(p)}</li>)}</ul>
      {step === 'plan' && (
        <div className="row">
          <button type="button" className="button" onClick={() => setStep('scan')}>{t('meeting.scan')}</button>
          <button type="button" className="button secondary" onClick={() => setStep('code')}>{t('meeting.enterCode')}</button>
        </div>
      )}
      {step === 'scan' && (
        <>
          <QrScanner onScan={(text) => void check({ scanned: text })} onError={() => { setError('camera'); setStep('code'); }} />
          <button type="button" className="button secondary small" onClick={() => setStep('code')}>{t('meeting.enterCode')}</button>
        </>
      )}
      {step === 'code' && (
        <form className="row" onSubmit={submitCode}>
          <label className="line">
            {t('meeting.codeLabel')}
            <input className={shake} value={code} onChange={(e) => { setCode(e.target.value); if (error === 'wrong') setError(null); }}
              inputMode="numeric" autoComplete="off" maxLength={7} aria-invalid={error === 'wrong'} />
          </label>
          <button type="submit" className="button" disabled={code.replace(/\s/g, '').length !== 6}>{t('meeting.confirm')}</button>
          <button type="button" className="button secondary small" onClick={() => setStep('scan')}>{t('meeting.scan')}</button>
        </form>
      )}
      {error === 'camera' && <p className="notice">{t('meeting.noCamera')}</p>}
      {error === 'wrong' && <p className="error" role="alert">{t('meeting.wrong')}</p>}
      {step === 'done' && (
        <>
          <p className="notice" role="status"><SuccessCheck>{t('meeting.verified').replace('{name}', who)}</SuccessCheck></p>
          <button type="button" className="button" onClick={() => onComplete({})}>{t('action.done')}</button>
        </>
      )}
    </div>
  );
}
