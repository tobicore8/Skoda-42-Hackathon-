// Flat-vector workplace scene for "Spot the Hazard".
// Strictly uses DESIGN.md CSS tokens (zero hardcoded hex values).
// Each hazard visually updates to its safe/resolved state as soon as the leader handles it.
import type { HazardId, ResolvedMap } from './rules';

interface Props {
  resolved: ResolvedMap;
  active: HazardId | null;
}

export function FloorScene({ resolved, active }: Props) {
  const fixed = (id: HazardId) => resolved[id] !== undefined;

  return (
    <svg className="hz-svg" viewBox="0 0 520 310" role="img" aria-hidden="true" focusable="false">
      {/* Background: split production bay (left) and team office (right) */}
      <rect x="0" y="0" width="312" height="310" fill="var(--surface)" />
      <rect x="312" y="0" width="208" height="310" fill="var(--white)" />

      {/* Top emerald architectural header band */}
      <rect x="0" y="0" width="520" height="22" fill="var(--emerald)" />
      <rect x="0" y="22" width="520" height="4" fill="var(--electric)" />

      {/* Zone labels in architectural wall strip */}
      <rect x="16" y="34" width="108" height="18" fill="var(--mint-grey)" />
      <rect x="330" y="34" width="96" height="18" fill="var(--mint-grey)" />

      {/* Floor plane */}
      <rect x="0" y="176" width="312" height="134" fill="var(--surface-2)" />
      <rect x="312" y="176" width="208" height="134" fill="var(--surface)" />

      {/* Pedestrian walkway strip between shop bay and office */}
      <rect x="208" y="176" width="84" height="134" fill="var(--mint-grey)" />
      <rect x="208" y="176" width="4" height="134" fill="var(--emerald)" opacity="0.45" />
      <rect x="288" y="176" width="4" height="134" fill="var(--emerald)" opacity="0.45" />
      {/* Dashed walkway centerline */}
      <rect x="248" y="188" width="4" height="18" fill="var(--white)" />
      <rect x="248" y="220" width="4" height="18" fill="var(--white)" />
      <rect x="248" y="252" width="4" height="18" fill="var(--white)" />
      <rect x="248" y="284" width="4" height="16" fill="var(--white)" />

      {/* Glass partition wall separating shop floor and team office */}
      <rect x="308" y="26" width="8" height="284" fill="var(--emerald)" />
      <rect x="316" y="42" width="6" height="134" fill="var(--mint)" />

      {/* ================================================================
          HAZARD 1: Emergency exit door (shop floor back wall, x~17%, y~34%)
          ================================================================ */}
      <g className={active === 'exit' ? 'hz-zone-active' : undefined}>
        {/* Door frame */}
        <rect x="52" y="66" width="72" height="110" fill="var(--emerald)" />
        <rect x="58" y="72" width="60" height="104" fill={fixed('exit') ? 'var(--mint)' : 'var(--surface-2)'} />
        {/* Push bar */}
        <rect x="64" y="124" width="48" height="6" fill="var(--emerald)" />
        {/* Illuminated EXIT sign above door */}
        <rect x="66" y="42" width="44" height="18" fill="var(--emerald)" />
        <rect x="72" y="47" width="32" height="8" fill="var(--electric)" />
        {/* Safe floor zone in front of exit */}
        <polygon points="48,176 128,176 140,200 36,200" fill={fixed('exit') ? 'var(--mint)' : 'var(--yellow)'} opacity={fixed('exit') ? '0.9' : '0.45'} />

        {!fixed('exit') ? (
          /* Two stacked crates blocking the exit door */
          <g>
            <rect x="54" y="138" width="66" height="44" fill="var(--grey)" />
            <rect x="58" y="142" width="58" height="36" fill="var(--orange)" />
            <rect x="58" y="156" width="58" height="5" fill="var(--emerald)" opacity="0.25" />
            <rect x="62" y="102" width="52" height="36" fill="var(--grey)" />
            <rect x="66" y="106" width="44" height="28" fill="var(--yellow)" />
            <rect x="82" y="106" width="12" height="28" fill="var(--emerald)" opacity="0.2" />
          </g>
        ) : (
          /* Cleared exit arrow on floor */
          <g>
            <polygon points="88,181 102,193 74,193" fill="var(--green)" />
            <rect x="84" y="191" width="8" height="8" fill="var(--green)" />
          </g>
        )}
      </g>

      {/* ================================================================
          HAZARD 2: Assembly bay & worker PPE (left foreground, x~24%, y~67%)
          ================================================================ */}
      <g className={active === 'ppe' ? 'hz-zone-active' : undefined}>
        {/* Marked work bay floor outline */}
        <rect x="20" y="210" width="168" height="82" fill="var(--white)" />
        <rect x="20" y="210" width="168" height="6" fill="var(--yellow)" />
        <rect x="20" y="286" width="168" height="6" fill="var(--yellow)" />

        {/* Assembly workbench / car door jig */}
        <rect x="34" y="224" width="62" height="46" fill="var(--emerald)" />
        <rect x="40" y="230" width="50" height="16" fill="var(--mint-grey)" />
        <rect x="40" y="250" width="22" height="12" fill="var(--electric)" opacity="0.55" />

        {/* Abstract faceless worker (DESIGN.md 7.1) */}
        <g>
          {/* Legs */}
          <rect x="116" y="250" width="9" height="26" fill="var(--emerald)" />
          <rect x="129" y="250" width="9" height="26" fill="var(--emerald)" />
          {/* Torso: plain grey before, electric high-vis vest after */}
          <rect x="112" y="216" width="30" height="36" rx="4" fill={fixed('ppe') ? 'var(--electric)' : 'var(--grey)'} />
          {fixed('ppe') && (
            <>
              <rect x="112" y="232" width="30" height="5" fill="var(--white)" />
              <rect x="112" y="242" width="30" height="4" fill="var(--white)" />
            </>
          )}
          {/* Head (faceless) */}
          <circle cx="127" cy="202" r="12" fill="var(--mint-grey)" />
          {/* Safety helmet + visor when fixed */}
          {fixed('ppe') && (
            <>
              <path d="M114 200a13 13 0 0 1 26 0z" fill="var(--emerald)" />
              <rect x="112" y="198" width="30" height="4" fill="var(--electric)" />
              <rect x="119" y="203" width="16" height="4" fill="var(--cyan)" />
            </>
          )}
        </g>
      </g>

      {/* ================================================================
          HAZARD 3: Spill & loose cable on pedestrian walkway (x~47%, y~78%)
          ================================================================ */}
      <g className={active === 'spill' ? 'hz-zone-active' : undefined}>
        {!fixed('spill') ? (
          <g>
            {/* Slick spill puddle */}
            <ellipse cx="246" cy="246" rx="34" ry="15" fill="var(--cyan)" opacity="0.55" />
            <ellipse cx="258" cy="252" rx="20" ry="8" fill="var(--emerald)" opacity="0.25" />
            {/* Loose extension cord snaking across walkway */}
            <path
              d="M204 236 C224 226, 240 264, 266 254 C280 248, 288 238, 298 242"
              fill="none"
              stroke="var(--red)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <rect x="292" y="238" width="10" height="8" fill="var(--emerald)" />
          </g>
        ) : (
          /* Clean walkway with safe overhead/side cable marker */
          <g>
            <rect x="218" y="238" width="64" height="18" fill="var(--mint)" />
            <rect x="234" y="244" width="32" height="6" fill="var(--green)" />
          </g>
        )}
      </g>

      {/* ================================================================
          HAZARD 4: Unlocked laptop with HR data (office desk, x~72%, y~64%)
          ================================================================ */}
      <g className={active === 'laptop' ? 'hz-zone-active' : undefined}>
        {/* Office desk */}
        <rect x="336" y="206" width="152" height="16" fill="var(--emerald)" />
        <rect x="344" y="222" width="10" height="62" fill="var(--grey-light)" />
        <rect x="470" y="222" width="10" height="62" fill="var(--grey-light)" />
        {/* Empty chair pushed back (unattended!) */}
        <rect x="394" y="242" width="36" height="36" fill="var(--mint-grey)" />
        <rect x="408" y="278" width="8" height="14" fill="var(--grey)" />
        <rect x="392" y="290" width="40" height="5" fill="var(--grey)" />

        {/* Open laptop sitting on desk */}
        <rect x="366" y="160" width="64" height="42" fill="var(--emerald)" />
        <rect x="371" y="165" width="54" height="32" fill={fixed('laptop') ? 'var(--emerald)' : 'var(--white)'} />
        <rect x="358" y="202" width="80" height="5" fill="var(--grey)" />

        {!fixed('laptop') ? (
          /* Exposed HR appraisal rows on unlocked screen */
          <g>
            <rect x="375" y="169" width="46" height="6" fill="var(--red)" />
            <rect x="375" y="179" width="34" height="4" fill="var(--grey)" />
            <rect x="375" y="186" width="42" height="4" fill="var(--grey-light)" />
            <rect x="375" y="192" width="28" height="4" fill="var(--grey)" />
          </g>
        ) : (
          /* Locked screen with emerald/electric padlock */
          <g>
            <rect x="391" y="179" width="14" height="11" fill="var(--electric)" />
            <path d="M394 179v-4a4 4 0 0 1 8 0v4" fill="none" stroke="var(--electric)" strokeWidth="2.5" />
          </g>
        )}
      </g>

      {/* ================================================================
          HAZARD 5: Unapproved 13h overtime shift board (office wall, x~84%, y~33%)
          ================================================================ */}
      <g className={active === 'overtime' ? 'hz-zone-active' : undefined}>
        {/* Wall whiteboard frame */}
        <rect x="386" y="64" width="110" height="74" fill="var(--emerald)" />
        <rect x="392" y="70" width="98" height="62" fill="var(--white)" />
        {/* Board header strip */}
        <rect x="392" y="70" width="98" height="12" fill="var(--surface-2)" />
        {/* Normal 8h shifts */}
        <rect x="398" y="88" width="50" height="8" fill="var(--green)" />
        <rect x="398" y="102" width="50" height="8" fill="var(--green)" />
        {/* Third bar: oversized red 13h bar before, balanced green 8h bar after */}
        {!fixed('overtime') ? (
          <g>
            <rect x="398" y="116" width="84" height="10" fill="var(--red)" />
            <rect x="454" y="116" width="4" height="10" fill="var(--white)" />
          </g>
        ) : (
          <g>
            <rect x="398" y="116" width="50" height="10" fill="var(--green)" />
            <rect x="452" y="116" width="18" height="10" fill="var(--mint)" />
          </g>
        )}
      </g>
    </svg>
  );
}
