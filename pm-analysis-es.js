// Deterministic localized analysis; no network, no external model.
(() => {
'use strict';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[¿?¡!.,]/g,' ').trim().replace(/\s+/g,' ');
const num=v=>new Intl.NumberFormat('es-MX',{maximumFractionDigits:4}).format(v);
const fmt=(v,u)=>v===null?'Faltante':u==='usd'?new Intl.NumberFormat('es-MX',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol'}).format(v):num(v)+(u==='percent'?'%':'');
const dif=(a,b)=>(Math.round(a*1e4)-Math.round(b*1e4))/1e4;
const months=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const en=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function answer(data,text){
 const q=norm(text),{rows,unit,target,lower}=data,values=rows.filter(r=>r.value!==null),n=values.length,missing=rows.length-n,first=values[0],last=values.at(-1),nums=values.map(r=>r.value),max=Math.max(...nums),min=Math.min(...nums);
 const f=v=>fmt(v,unit),gap=v=>unit==='percent'?num(v)+' puntos porcentuales':f(v),names=a=>a.slice(0,5).map(r=>r.label).join(', ')+(a.length>5?' y '+(a.length-5)+' más':'');
 const r=(intent,title,detail,math='',note='')=>({intent,title,detail,math,note:[note,math&&missing?missing+' de '+rows.length+' filas sin valor se excluyeron.':''].filter(Boolean).join(' ')});
 const limit=()=>r('help','Prueba otra pregunta','Pregunta por una sola métrica: promedio, mediana, total, rango, tendencia, valor máximo o mínimo, datos faltantes o cumplimiento de meta. También puedes comparar dos etiquetas.');
 const change=(a,b,intent='change',prefix='')=>{const d=dif(b.value,a.value),rel=a.value>0&&d!==0? ' Cambio relativo: '+num(Math.abs(d)/a.value*100)+'%.':'';return r(intent,prefix+(d===0?'Sin cambio neto':(d>0?'Aumento de ':'Disminución de ')+gap(Math.abs(d))),f(a.value)+' ('+a.label+') → '+f(b.value)+' ('+b.label+').'+rel,f(b.value)+' − ('+f(a.value)+') = '+gap(d)+'.'+(rel?' '+gap(Math.abs(d))+' ÷ '+f(a.value)+' × 100 ≈ '+num(Math.abs(d)/a.value*100)+'%.':''),unit==='percent'?'La diferencia entre tasas se expresa en puntos porcentuales.':'');};
 if(!q||text.length>300||/[<>@]/.test(text))return limit();
 if(/\b(por que|causa|provoco|motivo|razon)\b/.test(q))return r('cause','Los datos no establecen causas','Revisa el contexto y las definiciones. Los resultados descriptivos no demuestran causalidad.');
 if(/\b(prediccion|predice|pronostico|pronostica|futuro|proximo|proxima)\b/.test(q))return r('forecast','No puedo predecir el futuro','Puedo describir el patrón observado, pero una predicción requiere supuestos adicionales.');
 if(/^(?:genera |generar |crea |haz |dame )?(?:un |el )?resumen ejecutivo$|^informe para direccion$/.test(q)){
 const d=dif(last.value,first.value),met=target==null?null:values.filter(v=>lower?v.value<=target:v.value>=target).length;
 return r('executive','Resumen ejecutivo',data.name+': '+(d===0?'sin cambio neto':d>0?'aumentó':'disminuyó')+' de '+f(first.value)+' ('+first.label+') a '+f(last.value)+' ('+last.label+'), cambio de '+gap(Math.abs(d))+'. Valores entre '+f(min)+' y '+f(max)+'. '+(met===null?'No se estableció una meta.':met+' de '+n+' valores ('+num(met/n*100)+'%) cumplieron la meta de '+f(target)+(lower?' o menos.':' o más.')),f(last.value)+' − ('+f(first.value)+') = '+gap(d)+'. '+(met===null?'':met+' ÷ '+n+' × 100 ≈ '+num(met/n*100)+'%. ')+n+' valores numéricos; '+missing+' faltantes.', 'Próximo paso: '+(missing?'verificar los datos faltantes.':met===null?'definir una meta medible.':met<n?'revisar los periodos que no cumplieron la meta.':'seguir monitoreando y validar las cifras.')+' Los resultados no demuestran causas ni predicen resultados.');
 }
 if(/^vista general$|^resumen$/.test(q)){const a=change(first,last,'overview');a.detail+=' El valor máximo fue '+f(max)+' ('+names(values.filter(v=>v.value===max))+').';return a;}
 // Direct comparisons must name exactly two known labels; never substitute endpoints.
 const compare=/^(?:compara|comparar|comparacion entre|diferencia entre|cambio de) (.+?) (?:y|con|a|vs) (.+)$/.exec(q);
 const lookup=label=>{const matches=rows.filter(row=>{const key=norm(row.label);if(key===label)return true;const i=en.findIndex((m,j)=>[m,months[j],months[j].slice(0,3)].includes(key));return i>=0&&[en[i],months[i],months[i].slice(0,3)].includes(label)});return matches.length===1?matches[0]:null;};
 if(compare){const a=lookup(compare[1]),b=lookup(compare[2]);if(!a||!b||a===b)return r('help','Revisa las etiquetas','Usa dos etiquetas distintas que aparezcan en los datos.');if(a.value===null||b.value===null)return r('quality','Falta un valor','No se puede comparar una observación faltante.');return change(a,b);}
 if(/^que cambio en junio$/.test(q)&&data.example)return change(values[values.length-2],last);
 if(/^(?:que cambio|cambio|variacion|cuanto cambio|cambio total)$/.test(q))return change(first,last);
 if(/^(?:cual es |cual fue |calcula |dame )?(?:el |la )?(promedio|media|total|suma|mediana|rango)(?: de los datos)?$/.test(q)){
 const what=q.match(/\b(promedio|media|total|suma|mediana|rango)\b/)[1],sum=nums.reduce((s,v)=>s+Math.round(v*1e4),0)/1e4;
 if(what==='rango')return r('spread','Rango · '+gap(dif(max,min)),'Mínimo: '+f(min)+'. Máximo: '+f(max)+'.',f(max)+' − ('+f(min)+') = '+gap(dif(max,min))+'.');
 if(what==='mediana'){const sorted=[...nums].sort((a,b)=>a-b),a=sorted[Math.floor((n-1)/2)],b=sorted[Math.floor(n/2)],v=(a+b)/2;return r('median','Mediana · '+f(v),'Valor central de los datos ordenados.',n%2?'Posición '+((n+1)/2)+' de '+n+': '+f(v)+'.':'('+f(a)+' + '+f(b)+') ÷ 2 = '+f(v)+'.');}
 if(/total|suma/.test(what)){if(unit==='percent')return r('total','No se suman tasas','Usa el numerador y denominador combinados. También puedes pedir el promedio no ponderado.');return r('total','Total · '+f(sum),'Suma de '+n+' valores registrados.','Suma = '+f(sum)+'.','Suma únicamente valores comparables.');}
 return r('average','Promedio · '+f(sum/n),'Cada uno de los '+n+' valores tiene igual peso.',f(sum)+' ÷ '+n+' ≈ '+f(sum/n)+'.',unit==='percent'?'Promedio no ponderado; una tasa combinada requiere los recuentos originales.':'');
 }
 if(/^(?:(?:cual es|cual fue) )?(?:el )?(?:valor )?(maximo|minimo|mas alto|mas bajo|mayor|menor)$/.test(q)){const high=/maximo|alto|mayor/.test(q),v=high?max:min;return r(high?'highest':'lowest',(high?'Valor máximo':'Valor mínimo')+' · '+f(v),names(values.filter(x=>x.value===v))+'.','Se compararon '+n+' valores entre '+f(min)+' y '+f(max)+'.');}
 if(/^(?:hay |cuantos |cuantas )?(?:datos faltantes|valores faltantes|filas faltantes|faltantes|datos vacios|huecos)$/.test(q))return r('quality',n+' de '+rows.length+' filas tienen datos',missing+' faltantes; '+values.filter(v=>v.value===0).length+' ceros. '+(missing?'Faltan: '+names(rows.filter(v=>v.value===null))+'. ':'' )+'Un cero registrado cuenta; un dato faltante no.');
 if(/^(?:cumplimos la meta|se cumplio la meta|cumplimiento de (?:la )?meta|meta|cuantos cumplieron la meta|se alcanzo la meta)$/.test(q)){if(target==null)return r('target','Establece una meta primero','Agrega una meta y elige si un valor mayor o menor es mejor.');const met=values.filter(v=>lower?v.value<=target:v.value>=target);return r('target',met.length+' de '+n+' cumplieron la meta',last.label+': '+f(last.value)+'. Meta: '+f(target)+(lower?' o menos.':' o más.'),'Valores '+(lower?'≤':'≥')+' '+f(target)+': '+met.length+' ÷ '+n+' × 100 ≈ '+num(met.length/n*100)+'%.',met.length?'Cumplieron: '+names(met)+'.':'');}
 if(/^(?:cual es la |cual fue la )?tendencia$|^que destaca$|^mayor cambio$/.test(q)){const p=rows.slice(1).flatMap((b,i)=>b.value===null||rows[i].value===null?[]:[{a:rows[i],b,d:dif(b.value,rows[i].value)}]);if(!p.length)return r('trend','No hay pares consecutivos','Hay datos faltantes entre las observaciones.');if(q==='que destaca'||q==='mayor cambio'){const biggest=p.reduce((a,b)=>Math.abs(b.d)>Math.abs(a.d)?b:a);const result=change(biggest.a,biggest.b,'unusual','Mayor cambio · ');result.note+=' Revisa cómo se registraron los valores; el cambio no demuestra que sea un valor atípico.';return result;}return r('trend',last.value===first.value?'Mismo inicio y final':last.value>first.value?'Terminó con un valor mayor':'Terminó con un valor menor',p.filter(x=>x.d>0).length+' aumentos, '+p.filter(x=>x.d<0).length+' descensos y '+p.filter(x=>x.d===0).length+' sin cambio.','Se compararon '+p.length+' pares consecutivos.','Interpreta la tendencia temporal únicamente si las filas están en orden cronológico.');}
 return limit();
}
globalThis.PMAnalysisEs=Object.freeze({answer,fmt});
})();
