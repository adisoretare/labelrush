// Original vector artwork for the level game. Instruments stand on y=112 in a
// 120 square. Pictures carry no data. Every reading on screen comes from the
// site records, never from a drawing.
window.LRArt = (() => {
  'use strict'
  const I='#0c2a27', cream='#fff2cd', bone='#e3cf9b', amber='#ffcd56', gold='#d99a2b', rust='#d9602f', deep='#8f3518',
    steel='#a9bcb4', slate='#5d7a74', pine='#1d4a43', teal='#58d3c4', sea='#1b7f86', violet='#a893e8', sky='#bfe8e6'
  const S=`stroke="${I}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`
  const p=(d,f='none',extra=S)=>`<path d="${d}" fill="${f}" ${extra}/>`
  const c=(x,y,r,f,extra=S)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`
  const r=(x,y,w,h,f,q=3,extra=S)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${extra}/>`
  const e=(x,y,a,b,f,extra=S)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${extra}/>`
  const none='stroke="none"'
  const line=(d,s=I,w=2.6,x='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
  const tripod=(x,y)=>line(`M${x} ${y}L${x-24} 111M${x} ${y}L${x+24} 111M${x} ${y}V108`,I,7)+line(`M${x} ${y}L${x-24} 111M${x} ${y}L${x+24} 111M${x} ${y}V108`,bone,2.6)
  const gear={
    // Mars
    height:()=>tripod(58,66)+r(38,58,40,12,slate)+r(30,28,56,32,rust,6)+p('M30 36q0-8 8-8h40q8 0 8 8v4H30Z',amber)+c(76,48,8,I)+c(76,48,4.5,'#ff6a4a',none)+r(38,44,22,10,cream,2)+line('M42 49h4m4 0h6',I,2.4)+line('M88 48h26',"#ff6a4a",2.6,'stroke-dasharray="1 6"')+p('M44 28v-9h20v9Z',steel)+line('M54 19v-9',I,3)+c(54,9,3,amber),
    dust:()=>r(50,64,18,46,steel,3)+p('M40 111q19-9 38 0Z',slate)+p('M34 30h50l-7 36H41Z',cream)+p('M34 30h50l-2 9H36Z',bone)+line('M43 47h32M45 55h28',I,2.2)+e(59,30,25,7,pine)+e(59,30,14,3.6,I,none)+['16 20','24 34','12 42','98 18','106 32','96 46','88 8','30 9'].map((q,i)=>{const[a,b]=q.split(' ');return c(+a,+b,2+i%3,i%2?gold:rust,none)}).join('')+line('M8 28q8-7 14 0M94 26q8-7 16 0',gold,2.4),
    thermal:()=>tripod(60,70)+r(22,26,76,46,cream,8)+p('M22 34q0-8 8-8h60q8 0 8 8v3H22Z',rust)+c(48,53,17,I)+c(48,53,12.5,'#7a1f3d',none)+c(48,53,9,'#e5532d',none)+c(48,53,5,'#ffb53d',none)+c(45,49,2,'#fff',none)+r(72,44,18,20,pine,2)+p('M74 62v-6h4v6Z','#4aa6d8',none)+p('M79 62v-10h4v10Z',amber,none)+p('M84 62v-15h4v15Z',rust,none)+p('M34 26v-8h16v8Z',slate)+r(70,17,18,9,slate,2)+line('M79 17v-7',I,3)+c(79,9,3,teal),
    strip:()=>p('M18 92l10 18h74l8-18Z',deep)+p('M18 92q46-12 92 0-46 10-92 0Z',rust)+`<g transform="rotate(-7 60 60)">${r(14,44,92,34,cream,4)}${['#3f8fd0','#4fc3b4','#f2d15a','#f0963e','#d9482b'].map((f,i)=>r(21+i*16,51,13,14,f,2)).join('')}${line('M23 71h5m11 0h5m11 0h5m11 0h5m11 0h5',I,1.8)}${p('M50 41l5 7 5-7Z',I,none)}</g>`+line('M34 34q-5-6 0-12t0-12M60 30q-5-6 0-12t0-12M86 34q-5-6 0-12t0-12',rust,2.8),
    // Reef
    line:()=>r(26,14,68,34,'#9b6334',4)+[34,44,54,64,74,84].map(x=>line(`M${x} 17v28`,cream,5)+line(`M${x} 17v28`,I,1)).join('')+c(24,31,8,gold)+c(96,31,8,gold)+line('M96 31h12v-9',I,4)+line('M60 47v34',I,5)+line('M60 47v34',cream,2)+[56,66,76].map((y,i)=>r(55,y,10,4,[rust,amber,teal][i],1)).join('')+p('M53 82h14l8 26q-15 7-30 0Z',slate)+p('M53 82h5l-5 26q-6 0-8-1Z',steel,none)+line('M53 82h14l8 26q-15 7-30 0Z'),
    current:()=>line('M50 8v24',I,5)+line('M50 8v24',cream,2)+p('M36 32h34q24 4 34 18-10 14-34 18H36Z',amber)+p('M36 58h58q-9 8-24 10H36Z',gold,none)+line('M36 32h34q24 4 34 18-10 14-34 18H36Z')+p('M92 50l20-15v30Z',rust)+c(34,50,7,I)+p('M34 44Q20 30 27 12q14 10 10 32ZM34 56Q20 70 27 88q14-10 10-32Z',cream)+p('M28 50Q14 44 6 52q8 10 22 4Z',cream)+c(34,50,4.5,rust)+r(52,42,20,14,I,2)+line('M56 50h3l2-4 3 7 2-3h3',teal,2)+line('M10 100h34m10 0h46M22 110h54',teal,3),
    swell:()=>line('M60 6v20',I,4)+p('M60 6l18 6-18 7Z',amber)+p('M40 64l12-38h16l12 38Z',cream)+p('M46 45h28l4 11H42Z',rust)+e(60,72,38,13,rust)+p('M22 72q38 16 76 0l-8 15H30Z',deep)+c(60,33,4,amber)+line('M4 92q14-12 28 0t28 0 28 0 28 0',teal,4)+line('M4 104q14-12 28 0t28 0 28 0 28 0',sea,4),
    depth:()=>line('M60 4v22',I,5)+line('M60 4v22',cream,2)+p('M52 26h16l4 12H48Z',slate)+p('M24 38h60q24 4 24 15t-24 15H24q-14-3-14-15t14-15Z',cream)+p('M10 55q2 11 14 13h60q22-3 24-13Z',bone,none)+line('M24 38h60q24 4 24 15t-24 15H24q-14-3-14-15t14-15Z')+p('M18 38L8 25H4l4 22ZM18 68L8 81H4l4-22Z',rust)+c(92,52,8,I)+c(92,52,4.5,teal,none)+r(36,46,34,13,pine,3)+line('M41 53h4l2-4 3 8 3-6 2 2h9',teal,1.9)+line('M44 82q16 9 32 0M36 92q24 13 48 0M28 102q32 17 64 0',teal,3),
    // Forest
    wind:()=>line('M60 40v68',I,7)+line('M60 40v68',steel,2.6)+p('M42 111q18-9 36 0Z',slate)+line('M60 36L22 28M60 36l34-16M60 36l12 26',I,6)+line('M60 36L22 28M60 36l34-16M60 36l12 26',steel,2.6)+p('M14 20q14 0 14 14-16 2-14-14Z',amber)+p('M88 10q14 2 12 16-16-2-12-16Z',amber)+p('M64 60q12-6 18 6-12 10-18-6Z',amber)+c(60,36,8,rust)+line('M6 60h26m6 0h6M80 86h26M12 78h16',sky,3),
    canopy:()=>line('M36 40L16 26M84 40l20-14',I,6)+e(16,24,15,4,sky)+e(104,24,15,4,sky)+e(38,18,13,3.5,sky)+e(82,18,13,3.5,sky)+line('M46 34l-8-14M74 34l8-14',I,5)+p('M34 32h52l8 14-12 14H38L26 46Z',cream)+p('M26 46h68L82 60H38Z',bone,none)+line('M34 32h52l8 14-12 14H38L26 46Z')+c(60,56,12,I)+c(60,56,7,sea,none)+c(57,53,2.4,'#fff',none)+c(44,40,3,rust,none)+c(76,40,3,'#6fdc8c',none)+p('M60 72L32 110h56Z','#fff2cd','stroke="none" opacity=".22"')+p('M20 111q4-20 16-20 4-10 14-6 12-10 20 2 16-4 18 10 12 2 12 14Z','#4f8a52'),
    shade:()=>p('M30 56h60v44q0 12-12 12H42q-12 0-12-12Z',pine)+p('M26 56a34 34 0 0 1 68 0Z',cream)+p('M60 22a34 34 0 0 1 34 34H60Z','#8a7f63',none)+line('M26 56a34 34 0 0 1 68 0Z')+r(38,64,44,28,cream,3)+line('M42 86a18 18 0 0 1 36 0',I,2)+line('M60 87l10-12',rust,3.2)+c(60,87,3,I,none)+c(60,101,4,amber)+line('M60 12v-7M88 22l5-6M32 22l-5-6',amber,3),
    moisture:()=>p('M8 86q52-12 104 0v24q-52 6-104 0Z','#6a4427')+p('M8 86q52-12 104 0-52 9-104 0Z','#8d6038')+line('M60 50v58',I,8)+line('M60 50v54',steel,3)+p('M54 100h12l-6 13Z',slate)+r(36,16,48,40,'#4f8a52',10)+c(60,36,15,cream)+line('M50 40a11 11 0 0 1 20 0',I,1.8)+line('M60 39l6-9',rust,3)+c(60,39,2.6,I,none)+p('M22 62q-8 12 0 16 8-4 0-16Z','#4aa6d8')+p('M98 54q-9 13 0 18 9-5 0-18Z','#4aa6d8'),
    // Factory
    heat:()=>p('M20 30h62l14 8v18l-14 8H20Z',amber)+p('M20 50h76v6l-14 8H20Z',gold,none)+line('M20 30h62l14 8v18l-14 8H20Z')+p('M36 64h24l-6 42q-12 5-22 0Z',slate)+p('M60 66q12 0 9 14h-8',I,S)+r(14,36,10,22,I,2)+r(34,38,28,14,I,2)+`<text x="48" y="49.5" text-anchor="middle" fill="${teal}" font-family="Mono,monospace" font-size="11" font-weight="700">°C</text>`+c(96,47,6,rust)+line('M102 47h12',rust,3,'stroke-dasharray="1 5"')+p('M104 82q10 12 2 20-14 4-14-8 0-6 5-10 1 5 4 5 4-1 3-7Z',rust)+p('M104 95q4 5 0 8-6 0-5-5Z',amber,none),
    patch:()=>c(60,64,44,steel)+Array.from({length:10},(_,i)=>`<rect x="54" y="10" width="12" height="14" rx="2" fill="${steel}" ${S} transform="rotate(${i*36} 60 64)"/>`).join('')+c(60,64,38,steel,none)+c(60,64,32,slate)+`<g transform="rotate(-9 60 64)">${r(32,46,56,36,cream,5)}${p('M88 68v14H70Z',bone)}${['#4aa6d8','#58d3c4','#ffcd56','#d9602f'].map((f,i)=>c(41+i*12,58,4.6,f)).join('')}${line('M38 71h24',I,2.4)}</g>`,
    vibration:()=>p('M10 96h100v14H10Z',slate)+p('M22 96l8-14h60l8 14Z',steel)+r(36,46,48,38,rust,6)+p('M36 54q0-8 8-8h32q8 0 8 8v3H36Z',amber)+c(60,69,9,I)+line('M54 69h3l2-5 3 10 2-5h3',teal,1.9)+line('M84 60q18-2 14-22',I,4.6)+line('M84 60q18-2 14-22',cream,1.6)+line('M26 54q-8 12 0 24M16 48q-13 18 0 36M98 74q5-5 2-12M108 80q9-12 3-26',amber,3)+line('M44 38l5-13 6 20 6-31 6 27 5-11 4 8',cream,3),
    pressure:()=>r(50,84,20,22,gold,2)+p('M36 104h48v8H36Z',slate)+c(60,50,40,I)+c(60,50,35,cream)+line('M37 66A29 29 0 0 1 44 27',teal,5)+line('M50 22.5A29 29 0 0 1 76 26',amber,5)+line('M81 31A29 29 0 0 1 83 66',rust,5)+[-120,-80,-40,0,40,80,120].map(a=>`<path d="M60 24v5" stroke="${I}" stroke-width="2.4" transform="rotate(${a} 60 50)"/>`).join('')+line('M60 50L78 38',I,4.4)+c(60,50,5.5,rust)+r(50,62,20,9,bone,2,none),
    // Moon
    meter:()=>line('M84 36L104 6',I,4)+line('M84 36L104 6',steel,1.6)+c(104,6,3,rust)+r(22,36,74,60,violet,9)+p('M22 82h74v5q0 9-9 9H31q-9 0-9-9Z','#7d66c4',none)+line('M31 36h56q9 0 9 9v42q0 9-9 9H31q-9 0-9-9V45q0-9 9-9Z')+c(44,66,15,cream)+[0,1,2].map(i=>line(`M36 ${60+i*6}h16`,I,2)).join('')+r(66,46,23,14,I,2)+line('M69 53h5l2-4 3 8 2-4h4',amber,1.8)+c(72,74,5,amber)+c(85,74,5,rust)+line('M34 96v8m50-8v8',I,5),
    gravity:()=>line('M60 60L26 111M60 60l34 51M60 60v48',I,7)+line('M60 60L26 111M60 60l34 51M60 60v48',bone,2.6)+c(60,42,30,cream)+c(60,42,30,'none')+p('M31 48q29 14 58 0a30 30 0 0 1-58 0Z',violet)+line('M30 42a30 30 0 0 1 60 0')+r(26,38,68,8,gold,3)+line('M60 18v26',I,2)+p('M54 44h12l-6 13Z',rust)+c(60,17,3.4,I,none)+line('M14 84q-6 8 2 16M106 84q6 8-2 16',violet,3),
    flux:()=>p('M44 111l12-42h8l12 42Z',slate)+line('M50 92h20M47 102h26',I,2.2)+`<g transform="rotate(-32 60 48)">${p('M18 42q42 44 84 0Z',cream)}${e(60,42,42,9,bone)}${line('M60 44V14M34 44l26-30 26 30',I,2.6)}${c(60,13,5,rust)}</g>`+line('M94 14q8 6 8 16M101 5q13 9 13 26',amber,3.2),
    glare:()=>c(34,34,17,amber)+[0,45,90,135,180,225,270,315].map(a=>`<path d="M34 10V3" stroke="${amber}" stroke-width="4" stroke-linecap="round" transform="rotate(${a} 34 34)"/>`).join('')+line('M78 72v34',I,7)+line('M78 72v34',steel,2.6)+p('M56 111q22-9 44 0Z',slate)+`<g transform="rotate(-38 78 58)">${r(50,42,56,32,'#2f5f9e',3)}${line('M64 42v32M78 42v32M92 42v32M50 58h56',sky,1.8)}</g>`+line('M48 48l10 6M44 58l9 1',amber,3),
    // Final challenge
    warmth:()=>p('M20 112V64l40-22 40 22v48Z',amber)+line('M20 80h80M20 96h80',gold,4)+line('M20 112V64l40-22 40 22v48Z')+r(50,94,20,9,I,3)+r(66,10,14,52,cream,7)+c(73,64,11,rust)+line('M73 62V28',rust,5)+line('M84 22h6m-6 10h6m-6 10h6',I,2.2),
    damp:()=>p('M20 112V64l40-22 40 22v48Z',amber)+line('M20 80h80M20 96h80',gold,4)+line('M20 112V64l40-22 40 22v48Z')+r(50,94,20,9,I,3)+p('M44 10q-17 23 0 32 17-9 0-32Z','#4aa6d8')+p('M80 4q-12 17 0 24 12-7 0-24Z','#7cc7ea'),
    tag:()=>line('M28 24q14-16 30 2',I,3)+`<g transform="rotate(14 60 66)">${p('M30 36h48l18 18v46H30Z',cream)}${c(42,48,4.6,I)}${['#4aa6d8','#58d3c4','#ffcd56','#d9602f'].map((f,i)=>r(40+i*13,62,10,20,f,2)).join('')}${line('M42 91h36',I,2.4)}</g>`,
    road:()=>p('M8 100h104v11H8Z',slate)+line('M16 105h12m12 0h12m12 0h12m12 0h12',amber,2.6)+p('M18 92V64q0-8 8-8h46l22 18h8q6 0 6 8v10Z',rust)+p('M58 62h12l14 12H58ZM30 62h20v12H30Z',sky)+c(38,93,9.5,I)+c(38,93,4,steel,none)+c(88,93,9.5,I)+c(88,93,4,steel,none)+line('M20 40q8-8 0-16M34 44q12-13 0-28M48 46q17-17 0-38',amber,3.2)
  }
  const instrument=(key,cls='')=>`<svg class="qa-gear ${cls}" viewBox="0 0 120 120" aria-hidden="true">${gear[key]()}</svg>`

  // Notebooks of drilled, dived, walked or inspected sites.
  function notebook(rows){
    const n={12:1,48:2,144:3}[rows]
    return `<svg class="qa-gear" viewBox="0 0 120 120" aria-hidden="true">${Array.from({length:n},(_,i)=>{
      const y=92-i*20, f=[rust,sea,gold][i], x=18+i*3
      return p(`M${x} ${y}h78q8 9 0 18h-78q-7-9 0-18Z`,f)+p(`M${x+6} ${y+4}h72q4 5 0 10h-72Z`,cream)+line(`M${x+10} ${y+9}h62`,bone,2)
    }).join('')}${n===1?`<g transform="rotate(-10 60 58)">${r(32,28,56,58,cream,3)}${r(32,28,11,58,rust,2)}${[40,50,60,70].map((y,i)=>c(52,y,3,i%2?teal:rust,none)+line(`M60 ${y}h20`,slate,2.4)).join('')}</g>`:''}</svg>`
  }

  // Five crew members. A shared bust with different faces, hair and kit.
  const skin={mara:['#f0c39a','#d99f74'],inez:['#c98a5e','#a96d45'],sam:['#8a5636','#6d4128'],jo:['#e8b48a','#c98f66'],leila:['#b87b52','#96603c'],tomas:['#f1c9a5','#d7a37c']}
  function face(id,hair,extra=''){
    const [a,b]=skin[id]
    return p('M47 74h26v16H47Z',b,none)+hair.back+p('M38 46q0-22 22-22t22 22v12q0 22-22 25-22-3-22-25Z',a)+p('M60 83q22-3 22-25V46q0-10-5-15 2 34-17 52Z',b,'stroke="none" opacity=".5"')+
      c(51,54,2.7,I,none)+c(69,54,2.7,I,none)+line('M46 47q5-3 9-1M65 46q4-2 9 1',I,2.2)+line('M60 55v7h-3',b,2.4)+line('M52 69q8 6 16 0',I,2.4)+hair.front+extra
  }
  const crew={
    mara:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z',cream)+p('M46 86h28l-4 12H50Z',rust)+r(24,102,18,12,rust,2)+c(88,106,6,amber)+face('mara',{back:p('M34 52q-4-34 26-34t26 34l-4 22H38Z','#8f3518'),front:p('M38 46q2-18 22-18t22 18q-6-10-20-10-6 0-10 4-6 6-14 6Z','#b9502a')},line('M36 58q-3 0-3-6t3-6',I,3)+line('M36 60q2 12 14 12',I,2.4)+c(51,72,2.4,rust,none)),
    inez:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z',I)+p('M50 86h20v36H50Z',sea)+line('M60 90v30',amber,3)+face('inez',{back:p('M36 60q-6-42 24-42t24 42l3 24q-8 4-12-6H45q-4 10-12 6Z','#1b1a24'),front:p('M38 46q2-20 22-20t22 20q-14-4-22-12-8 10-22 12Z','#2b2937')},p('M38 26q22-11 44 0v9q-22-9-44 0Z',teal)+r(44,25,13,8,sky,3)+r(63,25,13,8,sky,3)),
    sam:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z','#4f6b3a')+p('M46 86l14 16 14-16Z',bone)+c(32,106,6,amber)+p('M80 102h16v10H80Z','#3b5230')+face('sam',{back:'',front:p('M38 48q-1-16 6-20h32q7 4 6 20l-3-8H41Z','#1d1512')},p('M22 30q38-12 76 0l-2 5q-36-8-72 0Z','#a8814b')+p('M38 28q2-18 22-18t22 18q-22-6-44 0Z','#c79d5e')+line('M39 26q21-6 42 0',deep,4)+p('M44 66q16 20 32 0-2 17-16 18-14-1-16-18Z','#1d1512','stroke="none" opacity=".85"')+line('M54 70q6 3 12 0',cream,2)),
    jo:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z','#2d5668')+p('M36 90l8 32M84 90l-8 32','none',`stroke="${amber}" stroke-width="9"`)+face('jo',{back:p('M40 60q-6-8-4-20h48q2 12-4 20Z','#54381f'),front:p('M38 48q0-10 4-14h36q4 4 4 14l-6-8H44Z','#6e4a29')},p('M34 34q0-24 26-24t26 24Z',amber)+p('M54 10h12v24H54Z',gold)+p('M28 34h64q2 6-2 7H30q-4-1-2-7Z',amber)+c(51,54,8.5,'none')+c(69,54,8.5,'none')+line('M59.5 54h1',I,2.4)),
    leila:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z','#5d4d9c')+p('M46 88q14 12 28 0v10q-14 9-28 0Z',violet)+c(34,106,6,amber)+face('leila',{back:p('M32 50q0-34 28-34t28 34q4 30-6 40-22 12-44 0-10-10-6-40Z','#8468cf'),front:p('M36 48q2-26 24-26t24 26q-10-16-24-16T36 48Z','#a98ee6')},line('M34 56V46q2-24 26-24t26 24v10',I,3.4)+r(29,50,9,17,rust,4)+r(82,50,9,17,rust,4)+line('M34 66q4 10 14 9',I,2.6)+c(49,75,2.8,I,none)),
    tomas:()=>p('M14 122q2-32 34-36h24q32 4 34 36Z',cream)+p('M46 86h28l-6 14H52Z',bone)+face('tomas',{back:'',front:''},p('M46 62q14-7 28 0l-2 14q-12 10-24 0Z','#d9d3c2')+line('M53 70q7 4 14 0',I,2.2)+p('M18 32q42-14 84 0l-3 6q-39-11-78 0Z',bone)+p('M38 30q0-18 22-18t22 18q-22-6-44 0Z',cream)+line('M24 38L34 78M96 38L86 78M42 36v42M78 36v42',slate,1,'opacity=".55"'))
  }
  const portrait=id=>`<svg class="qa-face" viewBox="8 6 104 110" aria-hidden="true">${crew[id]()}</svg>`

  // Seen from above. Each heads right.
  const vehicles={
    mars:()=>[[8,8],[26,8],[44,8],[8,44],[26,44],[44,44]].map(([x,y])=>r(x,y,13,8,I,3)).join('')+r(8,17,48,26,cream,6)+r(14,21,20,18,'#2f5f9e',2)+line('M24 21v18M14 30h20',sky,1.4)+r(40,22,12,16,rust,3)+c(59,30,5,amber)+line('M52 30h5'),
    ocean:()=>p('M6 18h32q20 2 28 12-8 10-28 12H6Z',cream)+r(14,23,18,14,rust,3)+c(43,30,4,amber)+line('M2 14q-6 16 0 32',sky,2),
    forest:()=>line('M20 16l24 28M44 16L20 44',I,6)+[[18,14],[46,14],[18,46],[46,46]].map(([x,y])=>c(x,y,10,'#dff5e6aa')).join('')+r(22,20,20,20,amber,6)+c(32,30,5,I)+c(32,30,2,teal,none),
    factory:()=>r(2,20,44,20,amber,5)+c(12,30,6,I)+r(44,14,12,32,slate,3)+p('M56 18l12-6v36l-12-6Z',teal),
    lunar:()=>[[8,8],[40,8],[8,44],[40,44]].map(([x,y])=>c(x+7,y+4,7,I)).join('')+r(8,17,48,26,violet,6)+c(28,30,11,cream)+c(28,30,3.4,rust,none)+c(59,30,5,amber),
    hive:()=>e(30,30,22,14,amber)+line('M22 18v24M31 16v28',I,5)+c(53,30,8,I)+e(26,12,12,8,'#ffffffbb')+e(26,48,12,8,'#ffffffbb')
  }
  const vehicle=w=>`<svg class="qa-vehicle" viewBox="0 0 72 60" aria-hidden="true">${vehicles[w]()}</svg>`

  const coin=(spent=false)=>`<svg class="qa-coin" viewBox="0 0 24 24" aria-hidden="true"${spent?' data-spent':''}><circle cx="12" cy="12" r="10" class="rim"/><path d="M7.5 14.8 11 8.6h2.6l-3.4 6.2Zm4 0L15 8.6h2.6l-3.5 6.2ZM6.7 16h9.8v1.7H6.7Z" class="mark"/></svg>`

  // How each model decides, drawn as the shape a student would see.
  const D='#ffb27a',T='#7fe6d6'
  const dots=(a,k)=>a.map(([x,y])=>k?`<path d="M${x} ${y-5.5}l5.5 5.5-5.5 5.5-5.5-5.5Z" fill="${T}"/>`:`<circle cx="${x}" cy="${y}" r="4.4" fill="${D}"/>`).join('')
  const A=[[72,18],[88,30],[96,50],[80,46],[60,14]],B=[[18,30],[14,54],[32,48],[46,62],[28,66]]
  const frame=x=>`<svg class="qa-rule" viewBox="0 0 110 80" aria-hidden="true"><rect x="1" y="1" width="108" height="78" rx="9" fill="#0a2523" stroke="#ffffff30"/>${x}</svg>`
  const amberLine=d=>`<path d="${d}" fill="none" stroke="${amber}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
  const rules=[
    ()=>frame(`<path d="M30 1L88 79H10q-9 0-9-9V10q0-9 9-9Z" fill="${T}" opacity=".17"/>`+dots(A,0)+dots(B,1)+amberLine('M30 3L86 77')),
    ()=>frame(`<ellipse cx="78" cy="30" rx="26" ry="23" fill="${D}" opacity=".2" stroke="${D}" stroke-dasharray="3 4"/><ellipse cx="28" cy="52" rx="24" ry="21" fill="${T}" opacity=".2" stroke="${T}" stroke-dasharray="3 4"/>`+dots([[72,18],[88,30],[80,44],[66,32]],0)+dots([[18,46],[30,58],[34,42],[22,62]],1)),
    ()=>frame(dots([[78,18],[92,36],[70,58]],0)+dots([[22,22],[40,50],[24,60]],1)+amberLine('M54 38L22 22M54 38L40 50M54 38L70 58')+`<circle cx="54" cy="38" r="10" fill="${amber}"/><text x="54" y="43.5" text-anchor="middle" font-size="15" font-weight="800" font-family="Manrope,sans-serif" fill="${I}">?</text>`),
    ()=>frame(`<path d="M56 38H109V70q0 9-9 9H56Z" fill="${T}" opacity=".17"/>`+dots([[20,18],[40,24],[78,18],[26,56],[96,24]],0)+dots([[70,54],[84,62],[96,50]],1)+amberLine('M56 78V38H108')),
    ()=>frame(`<path d="M34 40q2-22 24-22t24 20-24 24-24-22Z" fill="${T}" opacity=".17"/>`+dots([[16,18],[94,20],[18,64],[92,64],[56,8],[56,73]],0)+dots([[48,34],[62,32],[58,46],[70,44]],1)+amberLine('M34 40q2-22 24-22t24 20-24 24-24-22Z')),
  ]
  const rule=i=>rules[i]()
  return Object.freeze({instrument,notebook,portrait,vehicle,coin,rule,gear:Object.keys(gear),crew:Object.keys(crew),vehicles:Object.keys(vehicles)})
})()
