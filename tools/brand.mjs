// Shared by public dashboards, generated worksheets and dashboard art.
import { readFileSync } from 'node:fs';

export const brandHead = `<link rel="icon" type="image/svg+xml" href="images/pm-icon.svg">
<link rel="stylesheet" href="brand.css?v=20261231">`;
export const brandLink = `<a class="brand pm-signature" href="index.html#top" aria-label="ProgramMetrics.io home">
    <img class="pm-arrow" src="images/pm-arrow.svg" alt="" width="768" height="375">
    <span class="pm-type"><span class="pm-name"><img src="images/programmetrics.webp" alt="ProgramMetrics.io" width="1536" height="1409"></span><span class="pm-motto">Measure what matters</span></span>
  </a>`;

// Use an embedded mark so exported files and illustrations work on their own.
export const arrow = readFileSync(new URL('../images/pm-arrow.svg',import.meta.url),'utf8').trim();
export const offlineHeader = label => `<header><div class="wrap pm-offline">
  ${arrow}
  <div>Program<span>Metrics</span>.io<small>Measure what matters</small></div>
  <strong>${label}</strong>
</div></header>`;
export const offlineStyle = `
.pm-offline{display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:white;font:900 clamp(18px,5.3vw,24px)/1.1 Arial,Helvetica,sans-serif;letter-spacing:-.04em}
.pm-offline svg{width:3em;height:auto}
.pm-offline span{color:#00ead3}
.pm-offline small{display:block;color:#e1eff8;font-size:max(.53em,11px);text-align:center;letter-spacing:.06em;font-weight:500;margin-top:3px}
.pm-offline strong{margin-left:auto;letter-spacing:0;color:#c7d8e7;font:600 13px/1.2 system-ui,sans-serif}
@media(max-width:495px){.pm-offline{justify-content:center}.pm-offline strong{width:100%;text-align:center}}
@media print{.pm-offline,.pm-offline span,.pm-offline strong{color:#071827;font-size:10pt}.pm-offline strong{width:auto}.pm-offline small{display:none}.pm-offline svg path{fill:#071827}}
`;
