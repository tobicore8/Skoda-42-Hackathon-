// "Build Your Dream Team". Scenario pack 'dream-team'.
// Brief -> pick four colleagues -> give each one task -> see how the project went and why.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useT, type MessageKey } from '../../i18n';
import type { RendererProps } from '../pick';
import { CANDIDATES, PROJECT, TAKEAWAYS } from './content';
import {
  assign, composition, delegation, insights, isComplete, isPositive, MAX_SKILL, result, SKILLS, TEAM_SIZE,
  teamSkills, verdict, type Assignment, type Candidate, type Insight, type Skill,
} from './rules';
import './dreamTeam.css';

type Phase = 'brief' | 'pick' | 'delegate' | 'result';
const PHASES: Phase[] = ['brief', 'pick', 'delegate', 'result'];

export const SKILL_GLYPH: Record<Skill, string> = { tech: '⚙︎', plan: '☰', people: '☺︎', ideas: '✱' };
const initials = (name: string) => name.slice(0, 1);

export function DreamTeam({ onComplete, saving }: RendererProps<'scenario'>) {
  const { t, l10n } = useT();
  const [phase, setPhase] = useState<Phase>('brief');
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [plan, setPlan] = useState<Assignment>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const team = teamIds.map((id) => CANDIDATES.find((c) => c.id === id)!);

  useEffect(() => { if (phase !== 'brief') heading.current?.focus(); }, [phase]);

  function toggle(id: string) {
    setTeamIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < TEAM_SIZE ? [...ids, id] : ids));
    setPlan({});
  }

  function restart() {
    setTeamIds([]);
    setPlan({});
    setPhase('pick');
  }

  const step = t('dreamTeam.step').replace('{n}', String(PHASES.indexOf(phase) + 1)).replace('{total}', String(PHASES.length));

  return (
    <div className="dream-team">
      {phase === 'brief' && (
        <section className="dt-brief">
          <span className="dt-label">{t('dreamTeam.briefLabel')}</span>
          <h3 className="dt-brief-title">{l10n(PROJECT.title)}</h3>
          <p>{l10n(PROJECT.brief)}</p>
          <h4 className="dt-label">{t('dreamTeam.needs')}</h4>
          <ul className="dt-needs">
            {SKILLS.map((s) => (
              <li key={s}>
                <span className="dt-badge" aria-hidden="true">{SKILL_GLYPH[s]}</span>
                <span>{t(`dreamTeam.skill.${s}` as MessageKey)} <strong>{PROJECT.needs[s]}</strong></span>
              </li>
            ))}
          </ul>
          <button type="button" className="button" onClick={() => setPhase('pick')}>{t('dreamTeam.start')}</button>
        </section>
      )}

      {phase === 'pick' && (
        <>
          <p className="type-tag">{step}</p>
          <h3 ref={heading} tabIndex={-1} className="dt-heading">
            <strong>{t('dreamTeam.pickTitle')}</strong> <span>{t('dreamTeam.pickSub').replace('{n}', String(TEAM_SIZE))}</span>
          </h3>
          <TeamStatus team={team} />
          <ul className="dt-candidates" aria-label={t('dreamTeam.candidates')}>
            {CANDIDATES.map((c) => {
              const chosen = teamIds.includes(c.id);
              const full = !chosen && teamIds.length >= TEAM_SIZE;
              return (
                <li key={c.id} className={`dt-card${chosen ? ' chosen' : ''}`}>
                  <PersonHead person={c} />
                  <SkillDots person={c} />
                  <p className="dt-growth">
                    <span aria-hidden="true">{'↗'} </span>
                    {t('dreamTeam.growth').replace('{skill}', t(`dreamTeam.skill.${c.growth}` as MessageKey))}
                  </p>
                  <button
                    type="button"
                    className="button secondary small"
                    aria-pressed={chosen}
                    disabled={full || saving}
                    onClick={() => toggle(c.id)}
                  >
                    {chosen ? `✓ ${t('dreamTeam.remove')}` : t('dreamTeam.add')}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="dt-actions">
            <button type="button" className="button" disabled={team.length !== TEAM_SIZE} onClick={() => setPhase('delegate')}>
              {t('dreamTeam.toDelegate')}
            </button>
            {team.length !== TEAM_SIZE && (
              <span className="muted">{t('dreamTeam.pickMore').replace('{n}', String(TEAM_SIZE - team.length))}</span>
            )}
          </div>
        </>
      )}

      {phase === 'delegate' && (
        <Delegate team={team} plan={plan} heading={heading} step={step}
          onAssign={(taskId, personId) => setPlan((p) => assign(p, taskId, personId))}
          onBack={() => setPhase('pick')} onDone={() => setPhase('result')} />
      )}

      {phase === 'result' && (
        <Result team={team} plan={plan} heading={heading} saving={saving}
          onAgain={restart} onFinish={() => onComplete({ score: result(PROJECT, team, plan).score })} />
      )}
    </div>
  );
}

function PersonHead({ person }: { person: Candidate }) {
  const { t, l10n } = useT();
  return (
    <div className="dt-person">
      <span className="dt-avatar" aria-hidden="true">{initials(person.name)}</span>
      <span>
        <strong className="dt-name">{person.name}</strong>
        <span className="dt-role">{l10n(person.role)}</span>
        <span className="dt-chips">
          <span className="dt-chip">{t(`dreamTeam.level.${person.level}` as MessageKey)}</span>
          <span className="dt-chip">{t(`dreamTeam.personality.${person.personality}` as MessageKey)}</span>
        </span>
      </span>
    </div>
  );
}

function SkillDots({ person }: { person: Candidate }) {
  const { t } = useT();
  return (
    <ul className="dt-skills">
      {SKILLS.map((s) => {
        const label = t(`dreamTeam.skill.${s}` as MessageKey);
        return (
          <li key={s} aria-label={`${label}: ${person.skills[s]} / ${MAX_SKILL}`}>
            <span className="dt-skill-name" aria-hidden="true">{label}</span>
            <span className="dt-dots" aria-hidden="true">
              {Array.from({ length: MAX_SKILL }, (_, i) => <span key={i} className={i < person.skills[s] ? 'on' : ''} />)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Live team overview while picking: skill bars against the need, experience and personality mix. */
function TeamStatus({ team }: { team: Candidate[] }) {
  const { t } = useT();
  const have = teamSkills(team);
  const mix = composition(PROJECT, team);
  return (
    <section className="dt-status" aria-label={t('dreamTeam.status')}>
      <ul className="dt-slots" aria-label={t('dreamTeam.yourTeam')}>
        {Array.from({ length: TEAM_SIZE }, (_, i) => (
          <li key={i} className={team[i] ? 'filled' : ''}>
            <span className="dt-avatar" aria-hidden="true">{team[i] ? initials(team[i].name) : '+'}</span>
            <span className="dt-slot-name">{team[i]?.name ?? t('dreamTeam.empty')}</span>
          </li>
        ))}
      </ul>
      <ul className="dt-bars">
        {SKILLS.map((s) => {
          const met = have[s] >= PROJECT.needs[s];
          const label = t(`dreamTeam.skill.${s}` as MessageKey);
          return (
            <li key={s}>
              <span className="dt-bar-label">
                <span aria-hidden="true">{SKILL_GLYPH[s]} </span>{label}
                <span className="dt-bar-count">{have[s]} / {PROJECT.needs[s]} {met ? `✓` : ''}</span>
              </span>
              <span className="dt-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={PROJECT.needs[s]}
                aria-valuenow={Math.min(have[s], PROJECT.needs[s])}>
                <span style={{ transform: `scaleX(${Math.min(1, have[s] / PROJECT.needs[s])})` }} />
              </span>
            </li>
          );
        })}
      </ul>
      <p className="dt-mix">
        <span>{t('dreamTeam.experienceMix')}: <strong>{Math.round(mix.experience * 3)} / 3</strong></span>
        <span>{t('dreamTeam.personalityMix')}: <strong>{Math.round(mix.personality * TEAM_SIZE)} / {TEAM_SIZE}</strong></span>
      </p>
    </section>
  );
}

interface DelegateProps {
  team: Candidate[];
  plan: Assignment;
  step: string;
  heading: RefObject<HTMLHeadingElement | null>;
  onAssign: (taskId: string, personId: string) => void;
  onBack: () => void;
  onDone: () => void;
}

function Delegate({ team, plan, step, heading, onAssign, onBack, onDone }: DelegateProps) {
  const { t, l10n } = useT();
  return (
    <>
      <p className="type-tag">{step}</p>
      <h3 ref={heading} tabIndex={-1} className="dt-heading">
        <strong>{t('dreamTeam.delegateTitle')}</strong> <span>{t('dreamTeam.delegateSub')}</span>
      </h3>
      <p className="dt-callout"><span aria-hidden="true">{'💡︎'} </span>{t('dreamTeam.delegateTip')}</p>
      <ol className="dt-tasks">
        {PROJECT.tasks.map((task) => {
          const skillLabel = t(`dreamTeam.skill.${task.skill}` as MessageKey);
          return (
            <li key={task.id} className="dt-task">
              <div className="dt-task-head">
                <span className="dt-badge" aria-hidden="true">{SKILL_GLYPH[task.skill]}</span>
                <span>
                  <strong className="dt-name">{l10n(task.title)}</strong>
                  <span className="dt-role">{t('dreamTeam.needsSkill').replace('{skill}', skillLabel)}</span>
                </span>
              </div>
              <div className="dt-options" role="radiogroup" aria-label={l10n(task.title)}>
                {team.map((person) => {
                  const selected = plan[task.id] === person.id;
                  const wants = person.growth === task.skill;
                  return (
                    <button key={person.id} type="button" role="radio" aria-checked={selected}
                      className={`dt-option${selected ? ' selected' : ''}`} onClick={() => onAssign(task.id, person.id)}>
                      <span className="dt-avatar small" aria-hidden="true">{initials(person.name)}</span>
                      <span className="dt-option-text">
                        <strong>{person.name}</strong>
                        <span>{skillLabel} {person.skills[task.skill]} / {MAX_SKILL}{wants ? ` · ↗ ${t('dreamTeam.wantsToGrow')}` : ''}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="dt-actions">
        <button type="button" className="button secondary" onClick={onBack}>{t('dreamTeam.changeTeam')}</button>
        <button type="button" className="button" disabled={!isComplete(PROJECT, plan)} onClick={onDone}>{t('dreamTeam.run')}</button>
      </div>
    </>
  );
}

interface ResultProps {
  team: Candidate[];
  plan: Assignment;
  saving?: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
  onAgain: () => void;
  onFinish: () => void;
}

function Result({ team, plan, saving, heading, onAgain, onFinish }: ResultProps) {
  const { t, l10n, locale } = useT();
  const r = result(PROJECT, team, plan);
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  const v = verdict(r.score);
  const { fits } = delegation(PROJECT, team, plan);
  const meters: [MessageKey, number][] = [
    ['dreamTeam.meter.mix', r.composition.score],
    ['dreamTeam.meter.delivery', r.delivery],
    ['dreamTeam.meter.growth', r.growth],
  ];
  return (
    <>
      <section className="dt-brief dt-result">
        <span className="dt-label">{t('dreamTeam.resultLabel')}</span>
        <h3 ref={heading} tabIndex={-1} className="dt-brief-title">{t(`dreamTeam.verdict.${v}` as MessageKey)}</h3>
        <div className="dt-score">
          <span className="dt-score-value">{percent.format(r.score)}</span>
          <span className="dt-score-label">{t('dreamTeam.score')}</span>
        </div>
        <ul className="dt-meters">
          {meters.map(([key, value]) => (
            <li key={key}>
              <span>{t(key)} <strong>{percent.format(value)}</strong></span>
              <span className="dt-track dark" role="meter" aria-label={t(key)} aria-valuemin={0} aria-valuemax={100}
                aria-valuenow={Math.round(value * 100)}>
                <span style={{ transform: `scaleX(${value})` }} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <h4>{t('dreamTeam.whoDidWhat')}</h4>
      <ul className="dt-review">
        {fits.map(({ task, person, fit: f }) => person && (
          <li key={task.id} className={`dt-review-row ${f.kind}`}>
            <span className="dt-avatar small" aria-hidden="true">{initials(person.name)}</span>
            <span>
              <strong>{person.name}</strong>{' → '}{l10n(task.title)}
              <span className="dt-fit">{t(`dreamTeam.fit.${f.kind}` as MessageKey)}</span>
            </span>
          </li>
        ))}
      </ul>

      <h4>{t('dreamTeam.feedback')}</h4>
      <ul className="dt-insights">
        {insights(PROJECT, team, plan).map((i, n) => (
          <li key={n} className={isPositive(i) ? 'good' : 'warn'}>
            <span className="dt-insight-icon" aria-hidden="true">{isPositive(i) ? '✓' : '!'}</span>
            <span>
              <span className="visually-hidden">{t(isPositive(i) ? 'dreamTeam.good' : 'dreamTeam.improve')}: </span>
              <InsightText insight={i} />
            </span>
          </li>
        ))}
      </ul>

      <h4>{t('dreamTeam.takeaways')}</h4>
      <ul className="dt-takeaways">{TAKEAWAYS.map((x, n) => <li key={n}>{l10n(x)}</li>)}</ul>

      <div className="dt-actions">
        <button type="button" className="button secondary" disabled={saving} onClick={onAgain}>{t('dreamTeam.again')}</button>
        <button type="button" className="button" disabled={saving} onClick={onFinish}>{t('dreamTeam.finish')}</button>
      </div>
    </>
  );
}

function InsightText({ insight }: { insight: Insight }) {
  const { t } = useT();
  const skill = (s: Skill) => t(`dreamTeam.skill.${s}` as MessageKey);
  let text = t(`dreamTeam.insight.${insight.kind}` as MessageKey);
  const values: Record<string, string> = {};
  if ('skill' in insight) values.skill = skill(insight.skill);
  if ('name' in insight) values.name = insight.name;
  if ('mentor' in insight) values.mentor = insight.mentor;
  if ('expert' in insight) { values.expert = insight.expert; values.junior = insight.junior; }
  if ('personality' in insight) values.personality = t(`dreamTeam.personality.${insight.personality}` as MessageKey);
  for (const [k, v] of Object.entries(values)) text = text.split(`{${k}}`).join(v);
  return <>{text}</>;
}
