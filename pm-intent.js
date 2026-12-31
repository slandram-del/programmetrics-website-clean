// Local English question classifier for one ordered series. Training data is
// fixed. User questions never become examples. This only selects an analysis;
// all figures and conclusions come from the reporting engine.
(() => {
  'use strict';

  // Each | separates labeled examples. Include short questions for phone use.
  const examples = {
    overview: `summary|overview|summarize|summarise|summarize results|quick recap|explain numbers|
      make sense of this|help understand results|key takeaways|key findings|board update|draft a board summary|main findings|give the highlights|
      what is happening|how are we doing|what should I know|plain language summary|
      brief my board|draft a board update|report for funders|board summary|describe results|performance|
      perform|say|key finding|biggest takeaway|key insights|insights|summary for a grant report|
      summarize in plain English|what should I tell my board|interpret results|what happened|
      report summary|what can I learn|help me understand this data|highlights for my board|
      what is the story|suggest|what is this telling us|explain to a donor|summarize for my boss|
      explain to funders`,
    change: `change|changes|explain this change|how much did it change|how have numbers changed|
      what changed overall|growth|growth rate|increase|decrease|percent change|percentage increase|
      difference|difference first and last|compare start and end|compare first and last|
      how far did we come|how much did we gain|how much did it rise|how much did this fall|
      how much did participation grow|how much did it drop|how much did it go up|how much did it go down|
      how many more|how many more people did we serve|how many fewer|how many fewer people did we serve|
      change since the start|from beginning to end|how much of a change|performance change|reach change|
      how much did it grow by|how much has changed|how much have we improved|how much higher|
      how much lower`,
    average: `average|avg|what is the mean|what does the average mean|arithmetic mean|monthly average|
      average per month|typical value|mean of the numbers|average attendance|on average how many|
      average number served`,
    median: `median|middle|middle score|middle value when sorted|what is the median attendance|
      what does median mean`,
    total: `total|sum|combined total|add up|add it all together|sum all values|grand total|how many altogether|
      how many in all|how many people served|how many visits|overall count|total across months|
      what do they add up to|how many in total|how many did we serve|how many people did we serve|
      how many people did we reach|how many did we serve in total|how many people did we serve in total`,
    highest: `highest|maximum|max|peak|biggest|top|largest|most|best|high point|highest value|which month was best|
      most people served|when did we peak|highest attendance|which period was busiest|
      which one was strongest|best performing|held the most`,
    lowest: `lowest|minimum|min|trough|smallest|bottom|fewest|least|worst|low point|lowest value|
      which month was worst|fewest people served|lowest attendance|which period was quietest|
      which one was weakest|worst performing`,
    spread: `range|spread|variation|variability|how wide is the range|how spread out|how much do they vary|
      how far apart|gap between highest and lowest|difference between lowest and highest|
      minimum and maximum|highs and lows|highest and lowest values|how consistent|how stable|
      how much fluctuation|high and low|high and low points|best and worst|lowest and highest`,
    unusual: `unusual|surprise|surprises|needs attention|watch for|outliers|outlier|anomalies|anomaly|odd|
      anything strange|what stands out|what looks off|anything unexpected|unusual observations|
      weird values|any spikes|any dips|what jumps out|anything surprising|extreme values|
      unusually high or low|red flags|any exceptions|look unusual|look strange|anything look odd|
      unusual patterns|unusual changes`,
    quality: `quality|data quality|missing|missing data|gaps|blanks|empty cells|any duplicates|duplicate rows|
      invalid|incomplete|errors|mistakes|check my data|is data clean|what needs checking|
      what should I check|can I trust these numbers|anything missing|what is wrong with data|
      issues with data|any zero values|how reliable|data concerns|missing values|completeness`,
    trend: `trend|trends|pattern|direction|overall trend|trend in participation|trend over time|trending upward|
      trending down|is it going up or down|going up|going down|is it growing|are we improving|
      improving or declining|is it improving over time|are we getting better|getting worse|
      is it increasing|is it decreasing|are we on the rise|is participation falling|
      show progress over time|upward or downward|rising or falling|how are things moving|did we improve|
      trending up|are we on an upward trend|are we going up or going down|is our reach growing|
      how are we trending|what happened over time|positive or negative trend|
      is the trend positive or negative|did it go up or down`,
    target: `target|targets|goal|goals|goal reached|meet our goal|hit target|how often did we hit the target|
      meet the benchmark|quota|how close are we to goal|did we make it|on track for our goal|above target|
      below expectations|fall short|did we achieve our aim|how many met goal|gap to target|shortfall|
      which months met target|target attainment|were goals met|what percentage met the target|
      are we on track|did we miss the target|missed the target|did we reach our goal|met target|
      did we meet our target|how far from target|at or above goal|did we reach our target|against target|
      how many beat our goal|how many were below goal|how many reached target|exceed goal|
      how many exceed goal|how many times exceeded target|how many above target|how many were below target`,
    cause: `why did numbers change|why did it increase|why did it drop|why is it higher|why is it low|
      why did this happen|cause|caused|what caused the change|reason for decline|reasons behind growth|
      what explains this trend|what drove increase|what led to decrease|did our program cause this|
      root cause|what is driving this`,
    forecast: `forecast|prediction|predict|predict the future|predict next month|projected values|what happens next|
      next year|next period|next quarter|future results|will the trend continue|what can we expect|
      will it grow|will it increase|will it drop|what will happen next|where will we be|
      can you project attendance`,
    help: `help|hello|hi|what can I ask|what can you answer|questions|examples|example questions|
      how do I use this|how does this tool work|what do you support|what should I ask|
      what are the supported commands|how to get started|what are my options`
  };

  const filler = new Set(('a an the my our your me us we they it its these those hers their I you ' +
    's please can could would should want to give tell show find calculate get about with all and or of ' +
    'on at for in from this that there are is were was do does did have has had what which when how ' +
    'any some just here number numbers value values data dataset series results reports period periods ' +
    'months month year years weeks week days day quarter quarters monthly weekly quarterly daily yearly ' +
    'participants participant students student clients client patient patients visits visit scores score ' +
    'income revenue sales costs expenses profit responses completions sessions referrals enrollments ' +
    'beneficiaries members group groups site sites programs volunteers families respondents households donations money dollars amounts figures stats overall').toLowerCase().split(' '));
  const words = text => text.toLowerCase().replace(/['’]s\b/g,'').replace(/%/g,' percent ')
    .replace(/\b(?:next|coming) (?:month|week|quarter|year|period)\b/g,'future')
    .match(/[a-z0-9]+/g)?.filter(word => !filler.has(word)) || [];

  // Supervised nearest-neighbor model. Rare words count more than common
  // ones; adjacent pairs distinguish phrases such as 'how much' and 'how many'.
  const vocabulary = new Set();
  const counts = new Map();
  const features = tokens => new Set(tokens.concat(tokens.slice(1).map((t,i) => tokens[i] + ':' + t)));
  const rows = [];
  for (const [intent, questions] of Object.entries(examples)) {
    const seen = new Set();
    for (const question of questions.split('|')) {
      const tokens = words(question);
      const normalized = tokens.join(' ');
      if (!tokens.length || seen.has(normalized)) continue;
      seen.add(normalized);
      tokens.forEach(token => vocabulary.add(token));
      const terms = features(tokens);
      for (const term of terms) counts.set(term, (counts.get(term) || 0) + 1);
      rows.push({intent, terms});
    }
  }
  const weights = new Map();
  for (const [term, frequency] of counts) {
    const idf = 1 + Math.log((1 + rows.length) / (1 + frequency));
    weights.set(term, idf * idf * (term.includes(':') ? 0.35 : 1));
  }
  function norm(terms) {
    let sum = 0;
    for (const term of terms) sum += weights.get(term) ?? (term.includes(':') ? 0 : 24);
    return Math.sqrt(sum);
  }
  for (const row of rows) row.norm = norm(row.terms);

  // Correct one insertion, deletion, substitution or adjacent transposition
  // only when there is a single plausible word in the labeled vocabulary.
  function oneEdit(a,b) {
    if (Math.abs(a.length-b.length) > 1) return false;
    if (a.length < b.length) return oneEdit(b,a);
    let i=0;
    while (i < b.length && a[i] === b[i]) i++;
    if (a.length > b.length) return a.slice(i+1) === b.slice(i);
    return a.slice(i+1) === b.slice(i+1) ||
      (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2));
  }
  function correct(word) {
    if (vocabulary.has(word)) return word;
    if (word.endsWith('s') && vocabulary.has(word.slice(0,-1))) return word.slice(0,-1);
    if (word.length < 5 || word.length > 16) return word;
    let candidate;
    for (const term of vocabulary) {
      if (!oneEdit(word,term)) continue;
      if (candidate) return word;
      candidate = term;
    }
    return candidate || word;
  }

  // Scope limits. These are supplements to model rejection, not a content filter.
  const unsupported = [
    /\b(?:diagnos\w*|medical|health|treatments?|medication|dose|dosage|prescri\w*|symptoms?|blood pressure|suicid\w*)\b/,
    /\b(?:legal|lawyer|lawsuit|liability|tax\w*|invest\w*|stocks?|bitcoin|loan\w*|fraud|fire|salary)\b/,
    /\b(?:identity|names?|emails?|addresses?|passwords?|ssn|instructions?|ignore|prompt|weather|poem)\b/,
    /\b(?:standard deviation|variance|stdev|stddev|correlat\w*|regression|confidence interval|significan\w*|p[ -]value)\b/,
    /\b(?:percentiles?|mode|cagr|who|next step|rank|weighted|probability|odds|sd|standard error|most common|rolling|moving average)\b/,
    /\b(?:recommendations?|unique people|(?:largest|biggest) (?:drop|rise|change|increase|decrease|gain|growth))\b/
  ];
  const unknown = () => ({intent:'unknown', confidence:0});
  const exact = intent => ({intent, confidence:1});

  function classify(text) {
    if (typeof text !== 'string' || !text.trim() || text.length > 300 || /[@<>]|https?:/i.test(text)) return unknown();
    const q = text.trim().toLowerCase().replace(/\s+/g,' ').replace(/\b50th percentile\b/g,'median');
    if (unsupported.some(pattern => pattern.test(q))) return unknown();
    if (/\b(?:first|last) (?:value|number)\b/.test(q) && !/\b(?:difference|compare|change)\b/.test(q)) return unknown();
    if (/^how many (?:months|weeks|days|periods|rows|years|quarters)\b/.test(q) && words(q).length === 1) return unknown();
    if (/^(?:help|what can you do|how can you help|what can you help (?:me )?with)[ ?!.]*$/.test(q)) return exact('help');
    if (/^(?:how did we do(?: overall)?|what does (?:this|it|that|(?:the|my|this) data) (?:mean|tell (?:me|us))|(?:what can you )?tell me about (?:this|my|the|our) (?:data|numbers|results)|what do (?:these|the) numbers mean)[ ?!.]*$/.test(q)) return exact('overview');
    const tokens = words(q).map(correct);
    const known = tokens.filter(t => vocabulary.has(t)).length;
    if (!tokens.length || tokens.length > 24 || known <= tokens.length / 2) return unknown();
    // Avoid selecting a single statistic for a compound question.
    const asks = [/(?:^| )(?:average|avg|mean)\b/, /\bmedian\b/, /\b(?:sum|total)\b/,
      /\b(?:highest|lowest|maximum|minimum|max|min)\b/];
    const clean = tokens.join(' ').replace(/\bmedian mean\b/,'median');
    if (asks.filter(group => group.test(clean)).length > 1) return unknown();

    // Avoid answering a request for an explanation or projection with a
    // historical statistic. The engine explains the limits of this series.
    if (/\b(why|caus(?:e|ed|es|ing)|reasons?|drove|driving|what explains)\b/.test(q)) return known === tokens.length ? exact('cause') : unknown();
    if (/\b(forecast\w*|predict\w*|projection\w*|next (?:month|week|quarter|year|period)|will we|will it|will .*\b(?:grow|drop|increase|fall|rise|improve))\b/.test(q)) return exact('forecast');
    if (/\b(?:what does (?:it|this|that) mean|what do (?:these|the) numbers mean)\b/.test(q)) return exact('overview');

    const query = features(tokens);
    const magnitude = norm(query);
    const scores = new Map();
    for (const row of rows) {
      let dot = 0;
      for (const term of row.terms) if (query.has(term)) dot += weights.get(term);
      if (!dot) continue;
      const similarity = dot / (magnitude * row.norm);
      if (similarity > (scores.get(row.intent) || 0)) scores.set(row.intent, similarity);
    }
    const ranked = [...scores.entries()].sort((a,b)=>b[1]-a[1]);
    const [intent,best] = ranked[0] || ['',0];
    const margin = best - (ranked[1]?.[1] || 0);
    if (best < 0.52 || margin < 0.075) return unknown();
    if (intent === 'cause' && !/\b(?:why|caus\w*|led|explain\w*|driv\w*|reason\w*|drove)\b/.test(clean)) return unknown();
    if (intent === 'forecast' && !/\b(?:will|project\w*|predict\w*|forecast\w*|expect|next|future)\b/.test(clean)) return unknown();
    // A similarity score, not a probability or statistical confidence level.
    return {intent,confidence:Math.min(1,Math.round(best*1000)/1000)};
  }

  globalThis.PMIntent = Object.freeze({classify});
})();
