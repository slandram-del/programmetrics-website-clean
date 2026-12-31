import { brandHead, brandLink } from './brand.mjs';
// Build read-only pages from public fictional aggregates. No workbook is required.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const panelHash='sha256-'+createHash('sha256').update(readFileSync(new URL('accessibility.js',root))).digest('base64');
const samples={
  'survey-reporting':{
    title:'Survey results',group:'Survey wave',names:['Baseline','Midpoint','Follow-up'],
    views:[
      ['Score','Average score',100,[73.5,85.7,78.4],'The average rose 12.2 points by midpoint. At follow-up it was still 4.9 points above baseline.','Only complete responses count. The survey waves may include different people.'],
      ['Completion','Completion rate',100,[91.7,83.3,83.3],'Each wave received 12 responses. Eleven were complete at baseline and ten at each later wave.','The overall rate uses all 36 responses. Five incomplete responses were excluded from scoring.'],
      ['Recommend','Rated 9 or 10',100,[36.4,40,40],'Four people in each wave gave a high rating. The percentage changed because fewer people finished the later surveys.','Each percentage uses the complete responses in its wave. Overall, 12 of 31 rated 9 or 10.']
    ]
  },
  'program-evaluation-dashboard':{
    title:'Program evaluation',group:'Program',names:['Family Support','Youth Services','Community Access'],
    views:[
      ['Outcome','Average outcome',100,[75.5,76.5,77.5],'Community Access had the highest average outcome. Its score was two points above Family Support.','Each program has ten records. The average can mask differences between individual results.'],
      ['Target met','Share meeting target',100,[50,60,60],'Five records met the target in Family Support and six in each of the other programs.','The target is an outcome score of at least 75. Overall, 17 of 30 records met it.'],
      ['Connected','Connection rate',100,[50,50,50],'Five of the ten records in each program show a service connection.','Connection and target attainment are separate measures. Count each connection once.']
    ]
  },
  'monthly-reporting-automation':{
    title:'Monthly reporting',group:'Month',names:['January','February','March','April','May','June'],
    views:[
      ['Issues','Open issues',3,[0,0,0,1,2,0],'May accounts for two of the three open issues. April accounts for the other one.','Issue counts are summed across three sources for each reporting month. One source can have multiple issues.'],
      ['On time','On-time refresh rate',100,[100,100,100,100,100,66.7],'Through May, all three sources were refreshed on time each month. In June, one refresh was still pending.','Each monthly rate uses three source records. Overall, 17 of 18 refreshes were on time.'],
      ['Validation','Validation pass rate',100,[100,100,100,100,66.7,100],'In May one of the three sources had a validation warning, even though every source was refreshed on time.','Only a pass counts toward this rate. Across the six months, 17 of 18 records passed.']
    ]
  },
  'referral-service-tracker':{
    title:'Referral follow-up',group:'Month referred',names:['January','February','March','April','May','June'],
    views:[
      ['Connected','Connection rate',100,[100,80,100,60,100,60],'April and June had the lowest connection rates. In each month, three of five referrals reached a service.','Five referrals came in each month. Across all six months, 25 of 30 reached a service.'],
      ['Unconnected','Without a connection',5,[0,1,0,2,0,2],'Four of the five referrals without a connection came in during April and June.','These counts include every referral without a recorded connection, regardless of whether it is still open.'],
      ['Overdue','Overdue follow-ups',5,[1,1,1,1,1,1],'One referral from each month needed follow-up as of August 10, 2026. Five of the six already had a connection.','The chart groups the six overdue follow-ups by the month of referral. A service connection does not close a follow-up task.']
    ]
  }
};
for(const [id,s] of Object.entries(samples)){
  const from=id+'-template.html',file=new URL(id+'-sample.html',root);
  const page=readFileSync(new URL(from,root),'utf8');
  const cards=page.match(/<dl class="wb-metrics">[\s\S]*?<\/dl>/)[0].replace(/\r/g,'');
  const controls=s.views.map(([short],i)=>`<input type="radio" name="metric" id="m${i}"${i===0?' checked':''}><label for="m${i}">${short}</label>`).join('\n');
  const panels=s.views.map(([choice,title,scale,values,insight,method],i)=>{
    const unit=/rate|Share|Rated/.test(title)?'%':'';
    const rows=values.map((v,k)=>`<div class="bar"><dt>${s.names[k]}</dt><dd><span aria-hidden="true" style="--fill:${(100*v/scale).toFixed(2)}%"></span>${v}${unit}</dd></div>`).join('\n');
    return `<section class="panel p${i}" aria-labelledby="title${i}">
      <div class="chart"><h2 id="title${i}">${title}</h2>
      <p class="scale">${s.group} · Scale from 0 to ${scale}${unit}</p>
      <dl class="bars">${rows}</dl></div>
      <div class="readout"><h3>What stands out</h3><p>${insight}</p><p class="method">${method}</p></div>
    </section>`;
  }).join('\n');
  const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src '${panelHash}'; img-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${s.title} | Sample dashboard | ProgramMetrics.io</title>
<link rel="stylesheet" href="dashboard-sample.css?v=2">
${brandHead}
<link rel="stylesheet" href="accessibility.css?v=1">
<script src="accessibility.js?v=1" defer integrity="${panelHash}"></script>
</head><body>
<header><nav>${brandLink}
<a class="back" href="${from}?v=3">About this workbook</a></nav></header>
<main>
<p class="eyebrow">Sample dashboard · Fictional data</p>
<h1>${s.title}</h1>
<p class="period">January to June 2026</p>
${cards}
<fieldset><legend>Choose a metric</legend>
${controls}
${panels}
</fieldset>
<footer><a href="templates-workflow-apps.html?v=3#catalog">All workbook previews →</a><a href="reporting-quick-start.html">Free resources →</a></footer>
</main></body></html>\n`;
  if(process.argv.includes('--check')){
    if(html!==readFileSync(file,'utf8'))throw new Error('Rebuild '+id);
  }else writeFileSync(file,html);
}
