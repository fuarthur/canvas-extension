export const todayStyles = `
  .today-page {
    max-width: 1150px;
    margin: 0 auto;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }
  .today-heading, .daily-section-head, .account-clock, .next-actions,
  .next-time, .next-meta, .today-feedback, .daily-budget p {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .today-heading { margin-bottom: 18px; }
  .today-heading h2 {
    margin: 0;
    font-size: clamp(24px, 2.5vw, 32px);
    font-weight: 695;
    letter-spacing: -.038em;
  }
  .account-clock { margin-left: auto; font-size: 13px; color: var(--cp-muted); gap: 6px; }
  .account-clock time { color: var(--cp-text); font-weight: 600; }
  .study-next {
    --hero-ink: #142f54;
    isolation: isolate;
    position: relative;
    overflow: hidden;
    background: var(--hero-ink);
    color: #fff;
    border-radius: 20px;
  }
  .campus {
    position: absolute;
    z-index: -2;
    right: 0;
    bottom: 0;
    height: 100%;
    width: auto;
    mask-image: linear-gradient(to right, transparent, #000 44%);
    pointer-events: none;
  }
  .campus:not([data-light="night"]) .campus-stars,
  .campus[data-light="night"] .campus-day { display: none; }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .campus .birds, .campus .clouds { transition: transform 1.8s ease-out; }
    .study-next:hover .clouds { transform: translateX(14px); }
    .study-next:hover .birds { transform: translate(-15px,-6px); }
    .campus-stars path { transition: filter 1s ease; }
    .study-next:hover .campus-stars path { filter: drop-shadow(0 0 5px #fff7df); }
  }
  .campus[data-light="day"] { --sky-mid: #4d92d4; --sky-edge: #9ed2fa; --sky-base: #e6f4ff; }
  .campus[data-light="dusk"] { --sky-mid: #ad7599; --sky-edge: #fba373; --sky-base: #ffcd9d; }
  .campus[data-light="night"] { --sky-top: #102748; --sky-mid: #243e6a; --sky-edge: #575f96; --sky-base: #896e9a; --skyline: #354d79; }
  .study-next::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(90deg,var(--hero-ink) 32%,transparent 69%);
    pointer-events: none;
  }
  .next-copy { padding: 28px 0 30px clamp(24px,3vw,38px); width: 56%; }
  .next-time { color: #d4e6ff; font-size: 15px; font-weight: 530; gap: 8px; }
  .next-time strong { font-weight: 630; color: #fff; }
  .next-copy h3 {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
    line-height: 1.13;
    font-size: clamp(32px,3.6vw,46px);
    font-weight: 695;
    letter-spacing: -.045em;
    margin: 11px 0 8px;
    text-wrap: balance;
  }
  .next-meta { color: #e2eeff; font-size: 15px; gap: 4px 9px; margin: 0; }
  .next-meta span + span::before { content: "·"; margin-right: 9px; }
  .next-actions { margin-top: 23px; gap: 9px; }
  .next-actions:empty { display: none; }
  .next-actions .control {
    min-height: 40px;
    border-radius: 9px;
    padding: 0 15px;
    font-weight: 600;
    font-size: 14px;
    background: #ffffff0e;
    color: #fff;
    border-color: #a3bbdc;
  }
  .next-actions .next-done { border-color: transparent; background: transparent; }
  .next-actions .control:first-child { background: #fff; color: #153961; border-color: #fff; }
  .next-actions .control:hover:not(:disabled) { background: #ddecff; color: #142f54; }
  .next-actions .control:focus-visible { outline-color: #ffd190; }
  .today-feedback { margin-top: 12px; color: var(--cp-success-on-bg); overflow-wrap: anywhere; }
  .today-columns { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px,4vw,62px); padding: 25px 2px 12px; }
  .today-columns > section { min-width: 0; }
  .daily-section-head { justify-content: space-between; margin-bottom: 12px; }
  .daily-section-head h3 { margin: 0; font-size: 20px; line-height: 1.3; letter-spacing: -.025em; font-weight: 660; }
  .daily-section-head button { color: var(--cp-accent-text); padding: 0 2px; font-size: 13px; }
  .time-track { list-style: none; padding: 0; margin: 0; }
  .time-entry {
    display: grid;
    grid-template-columns: 48px 14px minmax(0, 1fr);
    align-items: center;
    gap: 13px;
    position: relative;
    min-height: 37px;
    --mark: var(--cp-accent);
    --tint: var(--cp-accent-soft);
  }
  .time-entry time { color: var(--cp-muted); font-size: 13px; font-weight: 540; }
  .time-entry::before { content: ""; position: absolute; left: 67px; width: 2px; top: 0; bottom: 0; background: var(--cp-border); }
  .time-entry:first-child::before { top: 50%; }
  .time-entry:last-child::before { bottom: 50%; }
  .time-entry i {
    z-index: 1;
    box-sizing: border-box;
    height: 13px;
    width: 13px;
    background: var(--mark);
    border-radius: 50%;
    border: 3px solid var(--cp-bg);
    box-shadow: 0 0 0 1.5px var(--mark);
  }
  .time-entry.now { --mark: #e55d26; font-weight: 560; color: var(--cp-warning-on-bg); }
  .time-entry.now time { color: inherit; }
  .time-entry.event { --mark: var(--cp-chart-2); --tint: var(--cp-success-bg); }
  .timeline-link {
    display: grid;
    text-align: left;
    color: var(--cp-text);
    background: var(--tint);
    border: 0;
    border-left: 3px solid var(--mark);
    border-radius: 4px 10px 10px 4px;
    padding: 12px 15px;
    margin: 6px 0;
    overflow-wrap: anywhere;
    transition: box-shadow .15s var(--cp-ease);
  }
  .timeline-link:hover { box-shadow: inset 0 0 0 1px var(--mark); }
  .timeline-link strong, .deadline-title strong { font-size: 15px; font-weight: 630; }
  .timeline-link small { font-size: 13px; color: var(--cp-text); }
  .daily-budget { border-top: 1px solid var(--cp-border); margin-top: 22px; padding-top: 18px; }
  .daily-budget .daily-section-head { margin-bottom: 8px; }
  .daily-budget p { margin: 8px 0 0; justify-content: space-between; gap: 4px; }
  .daily-meter { background: var(--cp-border); height: 8px; border-radius: 6px; display: flex; overflow: hidden; }
  .daily-meter i { background: var(--cp-chart-2); }
  .daily-meter b {
    background: repeating-linear-gradient(115deg,var(--cp-accent) 0 4px,var(--cp-accent-border) 4px 8px);
    border-left: 2px solid var(--cp-bg);
  }
  .deadline-row {
    display: grid;
    grid-template-columns: 44px minmax(0,1fr) auto;
    align-items: center;
    gap: 14px;
    width: 100%;
    min-height: 66px;
    padding: 10px 12px;
    text-align: left;
    background: transparent;
    color: var(--cp-text);
    border: 0;
    border-bottom: 1px solid var(--cp-border);
    transition: background .15s var(--cp-ease), box-shadow .15s var(--cp-ease);
  }
  .deadline-row:hover { background: var(--cp-surface); border-radius: 10px; }
  .deadline-row[aria-pressed="true"] {
    background: var(--cp-surface);
    box-shadow: inset 0 0 0 1.5px var(--cp-accent);
    border-radius: 11px;
    border-color: transparent;
  }
  .date-tile {
    display: grid;
    justify-items: center;
    background: var(--cp-accent-soft);
    color: var(--cp-accent-text);
    line-height: 1.12;
    padding: 4px 2px;
    border-radius: 8px;
  }
  .date-tile small { font-weight: 580; font-size: 12px; }
  .date-tile b { font-size: 18px; }
  .deadline-title { display: grid; gap: 1px; }
  .deadline-title > * { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .deadline-title small, .deadline-effort { color: var(--cp-muted); font-size: 13px; }
  @media (max-width: 960px) {
    .today-columns { gap: 24px; }
    .deadline-row { gap: 9px; padding: 9px; }
    .next-copy { width: 61%; }
    .campus { max-width: 86%; }
    .study-next::after { background: linear-gradient(90deg, var(--hero-ink) 32%, transparent 76%), linear-gradient(var(--hero-ink), transparent 26%); }
  }
  @media (max-width: 740px) {
    .today-heading { margin-bottom: 12px; gap: 6px; }
    .today-heading h2 { font-size: clamp(20px,5.8vw,24px); }
    .account-clock { display: grid; grid-template-columns: auto auto; font-size: 11.5px; gap: 0 4px; text-align: right; }
    .account-clock .ui-icon { justify-self: end; width: 13px; height: 13px; }
    .account-clock span { grid-column: span 2; }
    .study-next { border-radius: 15px; }
    .next-copy { width: auto; padding: 19px clamp(15px,4vw,24px) clamp(105px,29vw,152px); }
    .next-copy h3 { font-size: clamp(26px,7vw,34px); margin: 6px 0; }
    .next-time, .next-meta { font-size: 13px; }
    .next-actions { gap: 4px; margin-top: 15px; }
    .next-actions .control { padding: 0 10px; font-size: 13px; min-height: 36px; }
    .campus { width: min(100%, 565px); max-width: 100%; height: auto; mask-image: none; }
    .study-next::after { background: linear-gradient(to top,transparent 56px, var(--hero-ink) min(38vw,200px)); }
    .today-columns { grid-template-columns: 1fr; padding: 18px 1px 0; gap: 22px; }
    .daily-section-head h3 { font-size: 18px; }
    .daily-section-head { margin-bottom: 6px; }
    .daily-budget { margin-top: 14px; padding-top: 12px; }
    .time-entry { gap: 9px; grid-template-columns: 40px 14px minmax(0, 1fr); }
    .time-entry::before { left: 55px; }
    .timeline-link { padding: 10px 12px; margin: 4px 0; }
  }
`;
