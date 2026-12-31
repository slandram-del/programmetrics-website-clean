// Source series for both the hero and the on-device conversation.
globalThis.pmExamples=[
 {name:'People served',example:'reach',unit:'number',target:null,values:[155,188,176,210,219,248]},
 {name:'Sessions held',example:'sessions',unit:'number',target:null,values:[25,31,30,39,35,42]},
 {name:'Program completions',example:'completions',unit:'number',target:null,values:[40,44,58,53,69,84]},
 {name:'Monthly sales',label:'Sales',example:'sales',unit:'usd',target:50000,values:[38000,42000,39000,48000,51000,56000]},
 {name:'Operating costs',label:'Costs',example:'cost',unit:'usd',target:30000,lower:true,values:[33000,31500,29800,30500,28000,27200]},
 {name:'Customer satisfaction',label:'Satisfaction',example:'satisfaction',unit:'percent',target:85,values:[78,80,83,81,85,89]}
].map(item=>({...item,rows:item.values.map((value,i)=>({label:['Jan','Feb','Mar','Apr','May','Jun'][i],value}))}));
