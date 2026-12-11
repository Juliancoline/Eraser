// Bibliothèque graphique ERASER — rendu des visuels validés
const D={k:{n:'Khim Tay',b:'#4e3570',d:'#2a1c3e',l:'#b9a9b4',m:'#3a2a52'},h:{n:'Héra',b:'#7d1f28',d:'#431015',l:'#c9a196',m:'#5e1820'},f:{n:'Filitus',b:'#42612a',d:'#233517',l:'#b2b48e',m:'#33491f'},r:{n:'Renanda',b:'#1f5a5e',d:'#0f3033',l:'#a9b4a2',m:'#184548'},u:{n:'Universelles',b:'#6b4a2e',d:'#3a2817',l:'#c7ae8e',m:'#523822'}};
const C={ink:'#1e1712',par:'#e4d6b6',parL:'#efe5cc',parD:'#d9c8a2',sep:'#7a4b22',use:'#b9a57c',mv:'#42612a',at:'#7d1f28'};
const F1="font-family:'IM Fell English SC',serif;",F2="font-family:'EB Garamond',serif;";
const cv=document.createElement('canvas').getContext('2d');const tw=(t,f)=>{cv.font=f;return cv.measureText(t).width;};
const GDEFS=`<defs>
<radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#5a3c14" stop-opacity="0"/><stop offset="1" stop-color="#5a3c14" stop-opacity=".38"/></radialGradient>
<radialGradient id="coin" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ecd08a"/><stop offset=".6" stop-color="#b08a3a"/><stop offset="1" stop-color="#6e4f18"/></radialGradient>
<linearGradient id="stl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f897d"/><stop offset=".45" stop-color="#ece7da"/><stop offset="1" stop-color="#7a7468"/></linearGradient>
<linearGradient id="irn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6e6a62"/><stop offset="1" stop-color="#2a2622"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b0404a"/><stop offset="1" stop-color="#4a0e14"/></linearGradient>
<linearGradient id="tin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4aea4"/><stop offset=".5" stop-color="#7f786e"/><stop offset="1" stop-color="#4f4a43"/></linearGradient>
<linearGradient id="sil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f4f5"/><stop offset=".5" stop-color="#b9c1c7"/><stop offset="1" stop-color="#6f7a82"/></linearGradient>
<linearGradient id="gol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dd96"/><stop offset=".5" stop-color="#c49a3e"/><stop offset="1" stop-color="#6e4f18"/></linearGradient>
<radialGradient id="aGlow"><stop offset="0" stop-color="#f4dd96" stop-opacity=".75"/><stop offset=".6" stop-color="#f4dd96" stop-opacity=".25"/><stop offset="1" stop-color="#f4dd96" stop-opacity="0"/></radialGradient>
<filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
</defs>`;
// ---------- icônes divinités (100x100)
const fingH=(x,y,l,w,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M${-w/2} 4 C${-w/2} ${-l*.5} ${-w*.46} ${-l*.85} ${-w*.32} ${-l+w*.3} C${-w*.22} ${-l-w*.12} ${w*.22} ${-l-w*.12} ${w*.32} ${-l+w*.3} C${w*.46} ${-l*.85} ${w/2} ${-l*.5} ${w/2} 4Z"/>`;
const gapH=(x,y,l,a,t,c)=>`<line transform="translate(${x} ${y}) rotate(${a})" x1="-6" y1="${-l*t}" x2="6" y2="${-l*t}" stroke="${c}" stroke-width="1.4"/>`;
function handH(c,bg){const Fg=[[66.5,53,23,7.8,26],[59,48.5,31,8.6,10],[50.5,47.5,35,9,-1],[42,48.5,31,8.8,-13],[34.5,66,22,10,-62]];
return `<g fill="${c}"><path d="M31 61 C30 52 34 47 41 46.5 H60 C67 47 71 51 71 58 L69.5 74 C67.5 82.5 60 87.5 50 87.5 C40 87.5 33 83.5 32 75Z"/>`+Fg.map(f=>fingH(...f)).join('')+`</g>`+Fg.map(f=>gapH(f[0],f[1],f[2],f[4],.38,bg)+gapH(f[0],f[1],f[2],f[4],.02,bg)).join('');}
const dripH=(x,y,l,w,c)=>`<path d="M${x-w/2} ${y} C${x-w/2} ${y+l*.5} ${x-w*.35} ${y+l*.8} ${x-w*.35} ${y+l} a${w*.35} ${w*.35} 0 0 0 ${w*.7} 0 C${x+w*.35} ${y+l*.8} ${x+w/2} ${y+l*.5} ${x+w/2} ${y}Z" fill="${c}"/><ellipse cx="${x}" cy="${y+l+w*.15}" rx="${w*.55}" ry="${w*.65}" fill="${c}"/>`;
const splH=(c)=>[[18,30,2],[84,20,1.6],[82,62,2.4],[14,72,1.3],[88,44,1.1],[24,18,1],[76,86,1.4]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
function gothSkull(c,bg){return `<path d="M50 6 L77 15 L88 38 L83 60 L73 67 L71 83 L59 92 H41 L29 83 L27 67 L17 60 L12 38 L23 15Z" fill="${c}"/><path d="M27 40 L44 37 L45 52 L33 56 L26 49Z" fill="${bg}"/><path d="M73 40 L56 37 L55 52 L67 56 L74 49Z" fill="${bg}"/><path d="M50 57 L55 67 L50 70 L45 67Z" fill="${bg}"/><path d="M36 75 H64" stroke="${bg}" stroke-width="1.6"/><path d="M41 75 V88 M47 75 V91 M53 75 V91 M59 75 V88" stroke="${bg}" stroke-width="1.8"/><path d="M50 6 L47 15 L52 20 L48 29 M77 15 L70 22 L72 28" stroke="${bg}" stroke-width="1.3" fill="none"/><path d="M23 15 L30 20" stroke="${bg}" stroke-width="1.3"/>`;}
const blob=(arr,c)=>arr.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
function oak(c,bg){return blob([[50,28,19],[32,34,14],[68,34,14],[38,20,12],[62,20,12],[24,47,11],[76,47,11],[50,44,16],[36,50,11],[64,50,11]],c)+`<path d="M44 52 C45 63 44 72 40 81 C36 86 30 88 24 90 H76 C70 88 64 86 60 81 C56 72 55 63 56 52Z" fill="${c}"/><path d="M50 60 V36 M50 48 L37 36 M50 44 L63 32 M44 54 L30 46 M56 54 L70 46" stroke="${bg}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M14 92 H86" stroke="${c}" stroke-width="3"/><path d="M40 84 C34 88 26 90 18 92 M60 84 C66 88 74 90 82 92" stroke="${c}" stroke-width="2.5" fill="none"/>`;}
function wheel(c,bg){let s='';for(let i=0;i<8;i++){const a=i*Math.PI/4,cs=Math.cos(a),sn=Math.sin(a);s+=`<line x1="${50+10*cs}" y1="${50+10*sn}" x2="${50+38*cs}" y2="${50+38*sn}" stroke="${c}" stroke-width="3.6"/><g transform="translate(${50+43*cs} ${50+43*sn}) rotate(${i*45+90})"><path d="M0 -7 C3 -5 3.2 -2 2 0 C3.2 2 3 5 0 7 C-3 5 -3.2 2 -2 0 C-3.2 -2 -3 -5 0 -7Z" fill="${c}"/></g>`;}
let pts=[];for(let i=0;i<24;i++){const a=i*2*Math.PI/24;[[0,30],[.15,30],[.25,35],[.55,35],[.65,30]].forEach(([f,r])=>{const b=a+f*2*Math.PI/24;pts.push(`${(50+r*Math.cos(b)).toFixed(1)} ${(50+r*Math.sin(b)).toFixed(1)}`);});}
return s+`<path fill-rule="evenodd" fill="${c}" d="M${pts.join(' L')}Z M25 50 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0Z"/><circle cx="50" cy="50" r="11" fill="${c}"/><circle cx="50" cy="50" r="5" fill="none" stroke="${bg}" stroke-width="1.4"/><circle cx="50" cy="50" r="1.6" fill="${bg}"/>`;}
const ICON={k:(c,bg)=>gothSkull(c,bg),h:(c,bg)=>`<g filter="url(#rough)">${handH(c,bg)}${dripH(43,84,9,4,c)}${dripH(53,86,13,4.6,c)}${dripH(62,80,7,3.4,c)}</g>${splH(c)}`,f:(c,bg)=>oak(c,bg),r:(c,bg)=>wheel(c,bg)};
// ---------- logo B2
function logoB2(x,y,size,col,id,sub){const k=size/48;return `<defs><mask id="lm${id}"><rect x="${x-400}" y="${y-120}" width="800" height="200" fill="#fff"/><g transform="translate(${x} ${y}) scale(${k}) translate(-160 -88)"><path d="M114 72 Q125 63 138 68 Q147 74 143 84 Q130 92 118 86 Q109 80 114 72Z" fill="#555"/><path d="M120 76 Q128 72 135 75 Q138 79 134 82 Q127 84 121 81Z" fill="#111"/></g></mask></defs>
<text x="${x}" y="${y}" text-anchor="middle" mask="url(#lm${id})" style="${F1}font-size:${size}px;letter-spacing:${5*k}px;fill:${col}">ERASER</text>`+
(sub?`<g transform="translate(${x} ${y}) scale(${k}) translate(-160 -88)"><path d="M120 102 q3 -3 6 0 q-3 3 -6 0Z M133 106 q2 -2 5 0 q-2 3 -5 0Z M145 101 q2 -2 4 0 q-2 2 -4 0Z" fill="#b9a57c"/><line x1="80" y1="112" x2="240" y2="112" stroke="#7a4b22" stroke-width=".8"/><text x="160" y="130" text-anchor="middle" style="${F2}font-style:italic;font-size:16px;fill:#7a4b22">game card</text></g>`:'');}
// ---------- éléments de carte
function pawnG(cx,cy,s,col){return `<g fill="${col}"><circle cx="${cx}" cy="${cy-s*.28}" r="${s*.15}"/><path d="M${cx-s*.12} ${cy-s*.12} h${s*.24} l${s*.06} ${s*.06} h${-s*.36}z"/><path d="M${cx-s*.08} ${cy-s*.06} C${cx-s*.09} ${cy+s*.12} ${cx-s*.2} ${cy+s*.22} ${cx-s*.24} ${cy+s*.28} h${s*.48} C${cx+s*.2} ${cy+s*.22} ${cx+s*.09} ${cy+s*.12} ${cx+s*.08} ${cy-s*.06}z"/><rect x="${cx-s*.3}" y="${cy+s*.28}" width="${s*.6}" height="${s*.08}"/></g>`;}
function grid(x,y,c,f,col,dirs){let s='';for(let j=0;j<7;j++)for(let i=0;i<7;i++){const dx=i-3,dy=j-3,X=x+i*c,Y=y+j*c,on=f(dx,dy);
s+=`<rect x="${X+.5}" y="${Y+.5}" width="${c-1}" height="${c-1}" fill="${on?col:'#e8dcbf'}" stroke="${on?C.ink:'#c2ae84'}" stroke-width="${on?.6:.5}"/>`;
if(!dx&&!dy)s+=`<rect x="${X+.5}" y="${Y+.5}" width="${c-1}" height="${c-1}" fill="${C.ink}"/>`+pawnG(X+c/2,Y+c/2,c,C.parL);}
(dirs||[]).forEach(([dx,dy])=>{const k=dx&&dy?3.95:4.15,cx=x+3.5*c+dx*k*c,cy=y+3.5*c+dy*k*c,a=Math.atan2(dy,dx)*180/Math.PI;s+=`<path transform="translate(${cx} ${cy}) rotate(${a})" d="M-3 -4 L3 0 L-3 4Z" fill="${col}"/>`;});
return `<rect x="${x-2}" y="${y-2}" width="${7*c+4}" height="${7*c+4}" fill="none" stroke="${C.ink}" stroke-width=".8"/>`+s;}
function orn(x,y,sx,sy,col,w=.9){return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${col}" stroke-width="${w}"><path d="M0 14 L0 0 L14 0"/><path d="M3 10 Q3 3 10 3"/><path d="M0 0 L5 5"/><circle cx="6.5" cy="6.5" r="1.3" fill="${col}"/></g>`;}
function wrap(runs,size,maxW){const L=[];let l=[],w=0;const sp=tw(' ',`${size}px "EB Garamond"`);runs.forEach(r=>r.t.split(' ').filter(Boolean).forEach(word=>{const ww=tw(word,(r.b?'700 ':'')+`${size}px "EB Garamond"`)*(r.b?1.06:1);if(l.length&&w+sp+ww>maxW){L.push(l);l=[];w=0;}w+=(l.length?sp:0)+ww;l.push({t:word,b:r.b});}));if(l.length)L.push(l);return L;}
function textBlock(runs,top,h,max,hl){if(runs.some(r=>r.ic||r.br))return textBlock2(runs,top,h,max,hl);let size=max,L=wrap(runs,size,262);while(L.length*size*1.22>h&&size>11.5){size-=.5;L=wrap(runs,size,262);}const lh=size*1.22,y0=top+(h-L.length*lh)/2+size*.85;
return L.map((l,i)=>`<text x="29" y="${(y0+i*lh).toFixed(1)}" style="${F2}font-size:${size}px;fill:${C.ink}">${l.map(w=>w.b?`<tspan style="font-weight:700;font-variant:small-caps">${w.t}</tspan>`:w.t).join(' ')}</text>`).join('');}
function seal(cx,cy,r,k,n){const p=D[k];return `<path d="M${cx} ${cy-r} C${cx+r*.6} ${cy-r*1.02} ${cx+r*1.05} ${cy-r*.5} ${cx+r} ${cy+r*.05} C${cx+r*1.02} ${cy+r*.6} ${cx+r*.5} ${cy+r*1.02} ${cx-r*.05} ${cy+r} C${cx-r*.62} ${cy+r*1.02} ${cx-r*1.02} ${cy+r*.55} ${cx-r} ${cy} C${cx-r*1.03} ${cy-r*.55} ${cx-r*.55} ${cy-r*.98} ${cx} ${cy-r}Z" fill="${p.b}" stroke="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="${r*.68}" fill="none" stroke="${p.l}" stroke-opacity=".6" stroke-width=".7"/><text x="${cx}" y="${cy+r*.36}" text-anchor="middle" style="${F2}font-weight:700;font-size:${r*1.05}px;fill:${C.parL};font-feature-settings:'lnum'">${n}</text>`;}
function coin(cx,cy,r,n){return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#coin)" stroke="#5a3e12"/><circle cx="${cx}" cy="${cy}" r="${r*.78}" fill="none" stroke="#f3dc9a" stroke-opacity=".7" stroke-width=".8" stroke-dasharray="1.2 1.4"/><text x="${cx}" y="${cy+r*.36}" text-anchor="middle" style="${F2}font-weight:700;font-size:${r*1.05}px;fill:#3a2508;font-feature-settings:'lnum'">${n}</text>`;}
const GEM={Commun:`<circle cx="20" cy="20" r="11" fill="url(#tin)" stroke="${C.ink}" stroke-width="1.4"/><ellipse cx="16.5" cy="15.5" rx="4" ry="2.6" fill="#fff" opacity=".35"/>`,
Rare:`<path d="M20 5 L33 20 L20 35 L7 20Z" fill="url(#sil)" stroke="${C.ink}" stroke-width="1.4"/><path d="M20 5 L20 35 M7 20 L33 20" stroke="${C.ink}" stroke-opacity=".35" stroke-width=".8"/><path d="M20 5 L26 20 L20 35 L14 20Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>`,
'Épique':`<path d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5Z" fill="url(#gol)" stroke="${C.ink}" stroke-width="1.4"/><path d="M20 2 L20 38 M2 20 L38 20" stroke="${C.ink}" stroke-opacity=".3" stroke-width=".8"/><circle cx="20" cy="20" r="3" fill="#fff4cc" stroke="${C.ink}" stroke-width=".8"/>`};
const gem=(x,y,r)=>`<g transform="translate(${x-8} ${y-8}) scale(.4)">${GEM[r]}</g>`;
function sword(cx,cy,ang,k){return `<g transform="translate(${cx} ${cy}) rotate(${ang}) scale(${k})" stroke="${C.ink}" stroke-width="${.9/k}"><path d="M-4 12 L-4 -40 L0 -50 L4 -40 L4 12Z" fill="url(#stl)"/><line x1="0" y1="-42" x2="0" y2="8" stroke="#6e685c" stroke-width="${.7/k}"/><path d="M-15 12 Q-17 14 -15 17 L15 17 Q17 14 15 12Z" fill="#7a4b22"/><circle cx="-16" cy="14.5" r="2.4" fill="#7a4b22"/><circle cx="16" cy="14.5" r="2.4" fill="#7a4b22"/><rect x="-2.6" y="17" width="5.2" height="14" rx="1.2" fill="#3a2212"/><circle cx="0" cy="34" r="4" fill="#7a4b22"/></g>`;}
function medal(cx,cy,fill,n){let s=`<circle cx="${cx}" cy="${cy}" r="21.5" fill="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="19.5" fill="${fill}" stroke="${C.par}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="#f0d2a4" stroke-opacity=".35" stroke-width=".7"/>`;
for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s+=`<circle cx="${(cx+Math.cos(a)*17.4).toFixed(1)}" cy="${(cy+Math.sin(a)*17.4).toFixed(1)}" r="1.1" fill="#d9c8a2"/>`;}
return s+`<text x="${cx}" y="${cy+8.5}" text-anchor="middle" style="${F2}font-weight:700;font-size:23px;fill:${C.parL};font-feature-settings:'lnum'">${n}</text>`;}
const atkM=(cx,cy,n)=>sword(cx,cy,-38,.62)+sword(cx,cy,38,.62)+medal(cx,cy,'url(#irn)',n);
const pvM=(cx,cy,n)=>medal(cx,cy,'url(#red)',n);
const split=(ks,key)=>{const n=ks.length;let s='';ks.forEach((k,i)=>{s+=`<stop offset="${(i/n).toFixed(3)}" stop-color="${D[k][key]}"/><stop offset="${((i+1)/n).toFixed(3)}" stop-color="${D[k][key]}"/>`;});return s;};
function card(ox,oy,sc,id,d){
let s=`<defs><filter id="gr${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="${(ox+oy)%97}"/><feColorMatrix values="0 0 0 0 .32  0 0 0 0 .22  0 0 0 0 .1  0 0 0 .32 0"/></filter>
<linearGradient id="fr${id}" x1="0" y1="0" x2="1" y2="1">${split(d.deck,'b')}</linearGradient>
<linearGradient id="ct${id}" x1="0" y1="0" x2="1" y2="0">${split(d.deck,'b')}</linearGradient>
<linearGradient id="il${id}" x1="0" y1="0" x2="1" y2="1">${d.deck.length>1?split(d.deck,'d'):`<stop offset="0" stop-color="${D[d.deck[0]].m}"/><stop offset="1" stop-color="${D[d.deck[0]].d}"/>`}</linearGradient>
<pattern id="ht${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="4" stroke="${D[d.deck[0]].l}" stroke-width=".55" stroke-opacity=".16"/></pattern>
<pattern id="st${id}" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="none" stroke="${D[d.deck[0]].l}" stroke-opacity=".14" stroke-width=".8"/><line x1="12" y1="0" x2="12" y2="6" stroke="${D[d.deck[0]].l}" stroke-opacity=".14"/></pattern>
<clipPath id="cp${id}"><rect x="10" y="10" width="300" height="428" rx="6"/></clipPath></defs><g transform="translate(${ox} ${oy}) scale(${sc})">`;
s+=`<rect width="320" height="448" rx="15" fill="url(#fr${id})"/><rect x="3.5" y="3.5" width="313" height="441" rx="12" fill="none" stroke="#fff" stroke-opacity=".15"/>`;
s+=`<g clip-path="url(#cp${id})"><rect x="10" y="10" width="300" height="428" fill="${C.par}"/><rect x="10" y="10" width="300" height="428" filter="url(#gr${id})"/><rect x="10" y="10" width="300" height="428" fill="url(#vig)"/></g>`;
s+=`<rect x="15" y="15" width="290" height="418" fill="none" stroke="${C.sep}" stroke-width=".9"/><rect x="18.5" y="18.5" width="283" height="411" fill="none" stroke="${C.sep}" stroke-width=".4"/>`+orn(15,15,1,1,C.sep)+orn(305,15,-1,1,C.sep)+orn(15,433,1,-1,C.sep)+orn(305,433,-1,-1,C.sep);
s+=`<path d="M64 22 H268 L280 35 L268 48 H64 L52 35Z" fill="url(#ct${id})" stroke="${C.ink}" stroke-width="1.2"/><path d="M67 25 H266 L275 35 L266 45 H67 L58 35Z" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width=".6"/>`;
let ns=18;while(tw(d.name,`${ns}px "IM Fell English SC"`)+d.name.length*1.2>196&&ns>12)ns-=.5;
s+=`<text x="170" y="41" text-anchor="middle" style="${F1}font-size:${ns}px;letter-spacing:1px;fill:${C.parL}">${d.name}</text>`;
s+=`<text x="170" y="64" text-anchor="middle" style="${F2}font-style:italic;font-size:12.5px;fill:#4a3826">${d.type}</text>`+gem(282,60,d.rar);
const ill=(p,pat)=>`<path d="${p}" fill="url(#il${id})"/><path d="${p}" fill="url(#${pat||'ht'}${id})"/><path d="${p}" fill="none" stroke="${C.ink}" stroke-width="1.6"/>`;
if(d.kind==='sort'){s+=ill('M24 230 V128 Q24 74 160 74 Q296 74 296 128 V230Z')+`<path d="M120 238 h80" stroke="${C.sep}" stroke-width=".6"/><path d="M160 234 l4 4 -4 4 -4 -4z" fill="${C.sep}"/>`+textBlock(d.txt,248,176,15,d.hl);}
else if(d.kind==='pion'){s+=ill('M24 74 H296 V190 H24Z');
s+=`<rect x="24" y="196" width="272" height="100" fill="${C.parD}" opacity=".7"/><path d="M24 296 V196 H296" fill="none" stroke="#8a744c"/><path d="M24 296 H296 V196" fill="none" stroke="#f3ead3"/><line x1="160" y1="203" x2="160" y2="290" stroke="${C.sep}" stroke-width=".5"/>`;
s+=`<text x="92" y="207" text-anchor="middle" style="${F1}font-size:11.5px;letter-spacing:.8px;fill:#4a3826">Déplacement <tspan style="${F2}font-weight:700;font-size:14px;fill:${C.mv}">${d.mvN}</tspan></text><text x="228" y="207" text-anchor="middle" style="${F1}font-size:11.5px;letter-spacing:.8px;fill:#4a3826">Portée <tspan style="${F2}font-weight:700;font-size:14px;fill:${C.at}">${d.atN}</tspan></text>`;
s+=grid(57,219,10,d.mv,C.mv,d.mvDirs)+grid(193,219,10,d.at,C.at,d.atDirs)+textBlock(d.txt,300,88,14,d.hl)+atkM(34,425,d.atk)+pvM(286,425,d.pv);}
else{s+=ill('M24 74 H296 V178 H24Z','st');
s+=`<rect x="24" y="186" width="272" height="54" fill="${C.parD}" opacity=".7"/><path d="M24 240 V186 H296" fill="none" stroke="#8a744c"/><path d="M24 240 H296 V186" fill="none" stroke="#f3ead3"/>`;
[['I','de base',null],['II','',2],['III','',4]].forEach((l,i)=>{const cx=69+i*91,lv=d.lv||0,cur=lv===i+1,next=lv&&i+1===lv+1;
if(cur)s+=`<rect x="${cx-40}" y="189" width="80" height="48" rx="4" fill="#7a4b22" fill-opacity=".14" stroke="#7a4b22" stroke-width="1"/>`;
if(next&&d.up&&d.up!=='none'){s+=`<circle cx="${cx}" cy="224" r="19" fill="url(#aGlow)"/><circle cx="${cx}" cy="224" r="12.5" fill="none" stroke="#c9a14a" stroke-width="1.6"/>`;if(d.up==='hover')s+=`<rect x="${cx-40}" y="189" width="80" height="48" rx="4" fill="#c9a14a" fill-opacity=".18" stroke="#b08a3a" stroke-width="1.2"/><g><rect x="${cx-42}" y="162" width="84" height="20" rx="3" fill="#1e1712"/><text x="${cx}" y="176" text-anchor="middle" style="${F2}font-size:12px;fill:#f4dd96">Améliorer</text></g>`;}
const doneLv=lv&&i+1<lv;s+=`<text x="${cx}" y="206" text-anchor="middle" style="${F1}font-size:15px;fill:${doneLv?'#8a744c':C.ink}">Niv. ${l[0]}</text>`;s+=l[2]?coin(cx,224,9,l[2]):`<text x="${cx}" y="228" text-anchor="middle" style="${F2}font-style:italic;font-size:12px;fill:#5a4630">${l[1]}</text>`;if(i<2)s+=`<path d="M${cx+40} 207 l6 6 -6 6" fill="none" stroke="${C.sep}" stroke-width="1.2"/>`;});
s+=textBlock(d.txt,248,148,14,d.hl)+pvM(286,425,d.pv);}
d.cost.forEach((c,i)=>{s+=c[0]==='$'?coin(30,32+i*36,16,c[1]):seal(30,32+i*36,16,c[0],c[1]);});
return s+'</g>';}
// ---------- dos D2
function back(id,k,ox,oy,sc){const d=D[k],P=C.par,PL=C.parL;
let s=`<defs><filter id="g${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="${id.length*7+3}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .95 0 0 0 0 .85 0 0 0 .09 0"/></filter>
<radialGradient id="v${id}" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<filter id="mg${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .32 0 0 0 0 .22 0 0 0 0 .1 0 0 0 .28 0"/></filter>
<clipPath id="c${id}"><rect width="320" height="448" rx="15"/></clipPath><clipPath id="m${id}"><circle cx="160" cy="196" r="80"/></clipPath></defs><g transform="translate(${ox} ${oy}) scale(${sc})"><g clip-path="url(#c${id})">`;
s+=`<rect width="320" height="448" fill="${d.b}"/><rect width="320" height="448" filter="url(#g${id})"/><rect width="320" height="448" fill="url(#v${id})"/></g>`;
s+=`<rect x="14" y="14" width="292" height="420" rx="6" fill="none" stroke="${P}" stroke-opacity=".85" stroke-width="1.2"/><rect x="19" y="19" width="282" height="410" rx="4" fill="none" stroke="${P}" stroke-opacity=".5" stroke-width=".6"/>`+orn(14,14,1.25,1.25,P,1.1)+orn(306,14,-1.25,1.25,P,1.1)+orn(14,434,1.25,-1.25,P,1.1)+orn(306,434,-1.25,-1.25,P,1.1);
s+=`<circle cx="160" cy="196" r="86" fill="${d.d}"/><circle cx="160" cy="196" r="80" fill="${P}"/><g clip-path="url(#m${id})"><rect x="80" y="116" width="160" height="160" filter="url(#mg${id})"/></g><circle cx="160" cy="196" r="80" fill="none" stroke="${d.d}" stroke-width="2"/><circle cx="160" cy="196" r="73" fill="none" stroke="${d.b}" stroke-width="1"/>`;
for(let i=0;i<4;i++){const a=i*Math.PI/2-Math.PI/2;s+=`<path transform="translate(${160+92*Math.cos(a)} ${196+92*Math.sin(a)}) rotate(${i*90})" d="M0 -6 L5 0 L0 6 L-5 0Z" fill="${P}"/>`;}
if(ICON[k])s+=`<g transform="translate(108 144) scale(1.04)">${ICON[k](d.b,P)}</g>`;
else s+=logoB2(160,208,23,d.b,'u'+id,false);
s+=`<path d="M110 312 H210" stroke="${P}" stroke-opacity=".7" stroke-width=".8"/><text x="160" y="342" text-anchor="middle" style="${F1}font-size:22px;letter-spacing:2px;fill:${PL}">${d.n}</text>`+logoB2(160,404,22,P,id,false);
return s+`</g>`;}
// motifs
const king=(x,y)=>Math.max(Math.abs(x),Math.abs(y))===1, cross=n=>(x,y)=>(x===0||y===0)&&(Math.abs(x)+Math.abs(y))>=1&&(Math.abs(x)+Math.abs(y))<=n;
const crossMin=mn=>(x,y)=>(x===0||y===0)&&(Math.abs(x)+Math.abs(y))>=mn;const diag=(x,y)=>x!==0&&Math.abs(x)===Math.abs(y);const diag1=(x,y)=>Math.abs(x)===1&&Math.abs(y)===1;const none=()=>false;
const O=[[1,0],[-1,0],[0,1],[0,-1]],X=[[1,1],[1,-1],[-1,1],[-1,-1]];
const CARDS={
liche:{kind:'pion',deck:['k'],name:'Liche des cendres',type:'Pion · Mort-vivant',rar:'Commun',cost:[['k',3]],atk:2,pv:4,mv:king,mvN:1,at:cross(3),atN:3,txt:[{t:'Riposte.',b:1},{t:'Quand ce pion meurt, invoquez une Araignée 1/1.'}]},
druid:{kind:'pion',deck:['h','f'],name:'Druidesse écorchée',type:'Pion · Corrompu',rar:'Rare',cost:[['h',2],['f',1],['$',2]],atk:3,pv:3,mv:cross(2),mvN:2,at:king,atN:1,txt:[{t:'Double attaque.',b:1},{t:'Quand ce pion inflige des dégâts, soignez 1 PV à un pion allié adjacent.'}]},
canon:{kind:'pion',deck:['r'],name:'Canonnière du récif',type:'Pion · Automate',rar:'Épique',cost:[['r',4]],atk:4,pv:2,mv:cross(1),mvN:1,at:cross(3),atN:8,atDirs:O,txt:[{t:'Ancré. Blindé.',b:1},{t:"Ne peut pas attaquer s'il s'est déplacé ce tour."}]},
guet:{kind:'pion',deck:['k'],name:'Guetteuse du crépuscule',type:'Pion · Spectre',rar:'Rare',cost:[['k',4]],atk:3,pv:2,mv:diag1,mvN:1,at:diag,atN:6,atDirs:X,txt:[{t:'Camouflage.',b:1},{t:"Attaque uniquement en diagonale, à toute distance jusqu'à 6 cases."}]},
abom:{kind:'pion',deck:['k','h','r'],name:'Abomination des trois cultes',type:'Pion · Corrompu',rar:'Épique',cost:[['k',1],['h',1],['r',1],['$',3]],atk:5,pv:5,mv:cross(1),mvN:1,at:king,atN:1,txt:[{t:'Riposte.',b:1},{t:"Quand ce pion attaque, choisissez : +2 ATK, soignez-le de 2 PV, ou déplacez-le d'une case."}]},
extase:{kind:'sort',deck:['h'],name:'Extase sanglante',type:'Sort',rar:'Rare',cost:[['h',3]],txt:[{t:"Choisissez un pion allié : il perd 2 PV et gagne +3 ATK jusqu'à la fin du tour."},{t:'Double attaque',b:1},{t:"jusqu'à la fin du tour. S'il élimine un pion adverse, regagnez les 2 PV perdus et piochez 1 carte. Si ce pion meurt ce tour, gagnez 2 faveurs Héra."}]},
bosquet:{kind:'bat',deck:['f'],name:'Bosquet sacré',type:'Bâtiment',rar:'Commun',cost:[['$',1]],pv:5,txt:[{t:'Passif :',b:1},{t:'au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.'},{t:'Actif :',b:1},{t:'payez 2 faveurs Filitus pour soigner 2 PV à un pion allié.'}]},
treb:{kind:'pion',deck:['u'],name:'Trébuchet',type:'Pion · Engin de siège',rar:'Rare',cost:[['$',4]],atk:5,pv:6,mv:none,mvN:0,at:crossMin(2),atN:'2 à 6',atDirs:O,txt:[{t:'Ne peut pas attaquer les cases adjacentes. Inflige +2 dégâts aux bâtiments.'}]}};

const PAI={p:c=>`<path d="M50 22 A28 28 0 1 1 26 36" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M12 30 L34 24 L32 46Z" fill="${c}"/>`,a:c=>`<path d="M58 6 L24 56 H46 L38 94 L76 40 H54 L64 6Z" fill="${c}"/>`};
function paBadge(x,y,r,kind,state){const used=state==='used';const ic=(c)=>`<g transform="translate(${x-r*.62} ${y-r*.62}) scale(${r*1.24/100})">${PAI[kind](c)}</g>`;
if(kind==='p')return `<circle cx="${x}" cy="${y}" r="${r}" fill="#efe5cc" stroke="#7a4b22" stroke-width="${r*.14}"/>`+ic('#7a4b22');
let s='';if(state==='ready'||state==='hover')s+=`<circle cx="${x}" cy="${y}" r="${r*1.7}" fill="url(#aGlow)"/>`;
return s+`<circle cx="${x}" cy="${y}" r="${r}" fill="${used?'#8a7f70':'url(#kBrz)'}" stroke="#1e1712" stroke-width="${r*.1}"/>`+ic(used?'#cfc5b2':'#efe5cc');}
function wrap2(runs,size,maxW){const L=[];let l=[],w=0;const sp=tw(' ',`${size}px "EB Garamond"`);
runs.forEach(r=>{if(r.br&&l.length){L.push(l);l=[];w=0;}if(r.ic){l.push({ic:r.ic});w+=size*1.3;return;}(r.t||'').split(' ').filter(Boolean).forEach(word=>{const ww=tw(word,(r.b?'700 ':'')+`${size}px "EB Garamond"`)*(r.b?1.06:1);if(l.length&&w+sp+ww>maxW){L.push(l);l=[];w=0;}w+=(l.length?sp:0)+ww;l.push({t:word,b:r.b,act:r.act});});});if(l.length)L.push(l);return L;}
function textBlock2(runs,top,h,max,hl){let size=max,L=wrap2(runs,size,262);while(L.length*size*1.3>h&&size>11.5){size-=.5;L=wrap2(runs,size,262);}const lh=size*1.3,y0=top+(h-L.length*lh)/2+size*.85;
let s='';let actLines=[];L.forEach((l,i)=>{if(l.some(w=>w.act))actLines.push(i);});
if(hl&&hl!=='none'&&actLines.length){const a=actLines[0],b=actLines[actLines.length-1];const yA=y0+a*lh-size*.95,yB=y0+b*lh+size*.4;
if(hl==='hover')s+=`<rect x="22" y="${yA}" width="276" height="${yB-yA}" rx="4" fill="#c9a14a" fill-opacity=".16" stroke="#b08a3a" stroke-width="1.2"/>`;
if(hl==='ready')s+=`<rect x="22" y="${yA}" width="276" height="${yB-yA}" rx="4" fill="#c9a14a" fill-opacity=".08"/>`;}
L.forEach((l,i)=>{const y=(y0+i*lh).toFixed(1);let x=29;const dim=hl==='used'&&l.some(w=>w.act);if(l[0].ic){s+=paBadge(x+size*.5,+y-size*.32,size*.52,l[0].ic,l[0].ic==='a'?hl:null);x+=size*1.3;l=l.slice(1);}
s+=`<text x="${x}" y="${y}" style="${F2}font-size:${size}px;fill:${dim?'#9a8c76':C.ink}">${l.map(w=>w.b?`<tspan style="font-weight:700;font-variant:small-caps">${w.t}</tspan>`:w.t).join(' ')}</text>`;});
if(hl==='used'&&actLines.length){const y=y0+actLines[actLines.length-1]*lh+size*1.25;s+=`<text x="292" y="${y}" text-anchor="end" style="${F2}font-style:italic;font-size:${size*.85}px;fill:#7a4b22">déjà utilisé ce tour</text>`;}
if(hl==='hover'&&actLines.length){const y=y0+actLines[0]*lh-size*1.4;s+=`<g><rect x="200" y="${y-15}" width="92" height="20" rx="3" fill="#1e1712"/><text x="246" y="${y-1}" text-anchor="middle" style="${F2}font-size:12px;fill:#f4dd96">Activer</text></g>`;}
return s;}
