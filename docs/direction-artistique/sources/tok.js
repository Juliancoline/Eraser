// jetons ronds vus du dessus — 100x100, centre 50,50
const KDEFS=`<defs>
<radialGradient id="kIv" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#e8dbbb"/><stop offset="1" stop-color="#a8935f"/></radialGradient>
<radialGradient id="kEb" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#7a6556"/><stop offset=".55" stop-color="#33281f"/><stop offset="1" stop-color="#0c0807"/></radialGradient>
<radialGradient id="kSh" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<radialGradient id="kPar" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f3ead4"/><stop offset=".7" stop-color="#e4d6b6"/><stop offset="1" stop-color="#c2ad80"/></radialGradient>
<linearGradient id="kGol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dd96"/><stop offset=".5" stop-color="#c49a3e"/><stop offset="1" stop-color="#6e4f18"/></linearGradient>
<linearGradient id="kIrn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a766e"/><stop offset="1" stop-color="#2a2622"/></linearGradient>
<linearGradient id="kRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b84650"/><stop offset="1" stop-color="#4a0e14"/></linearGradient>
<linearGradient id="kStl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f897d"/><stop offset=".45" stop-color="#ece7da"/><stop offset="1" stop-color="#7a7468"/></linearGradient>
<filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
</defs>`;
const KD={k:{b:'#4e3570',d:'#2a1c3e',l:'#b9a9b4'},h:{b:'#7d1f28',d:'#431015',l:'#c9a196'},f:{b:'#42612a',d:'#233517',l:'#b2b48e'},r:{b:'#1f5a5e',d:'#0f3033',l:'#a9b4a2'},u:{b:'#6b4a2e',d:'#3a2817',l:'#c7ae8e'}};
const INKK='#1e1712';
const num=(x,y,n,sz,col='#efe5cc')=>`<text x="${x}" y="${y+sz*.36}" text-anchor="middle" style="font-family:'EB Garamond',serif;font-weight:700;font-size:${sz}px;fill:${col};font-feature-settings:'lnum'">${n}</text>`;
function miniSwords(cx,cy,k){const sw=a=>`<g transform="translate(${cx} ${cy}) rotate(${a}) scale(${k})"><path d="M-4 12 L-4 -40 L0 -50 L4 -40 L4 12Z" fill="url(#kStl)" stroke="${INKK}" stroke-width="2"/><path d="M-15 12 Q-17 14 -15 17 L15 17 Q17 14 15 12Z" fill="#7a4b22" stroke="${INKK}" stroke-width="2"/></g>`;return sw(-38)+sw(38);}
function atkMed(cx,cy,r,n,swords=true){let s=(swords?miniSwords(cx,cy,r/34):'')+`<circle cx="${cx}" cy="${cy}" r="${r+1.2}" fill="${INKK}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#kIrn)" stroke="#e4d6b6" stroke-width="1.3"/>`;
for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s+=`<circle cx="${(cx+Math.cos(a)*r*.8).toFixed(2)}" cy="${(cy+Math.sin(a)*r*.8).toFixed(2)}" r="${r*.06}" fill="#d9c8a2"/>`;}
return s+num(cx,cy,n,r*1.15);}
function pvMed(cx,cy,r,n){let s=`<circle cx="${cx}" cy="${cy}" r="${r+1.2}" fill="${INKK}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#kRed)" stroke="#e4d6b6" stroke-width="1.3"/>`;
for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s+=`<circle cx="${(cx+Math.cos(a)*r*.8).toFixed(2)}" cy="${(cy+Math.sin(a)*r*.8).toFixed(2)}" r="${r*.06}" fill="#e8b4a8"/>`;}
return s+num(cx,cy,n,r*1.15);}
const ic=(dk,x,y,sz,col,bg)=>ICON[dk]?`<g transform="translate(${x-sz/2} ${y-sz/2}) scale(${sz/100})">${ICON[dk](col,bg)}</g>`:'';
const shadowK=`<circle cx="52.5" cy="54" r="45" fill="#000" opacity=".3"/>`;
// J1 — médaille : anneau joueur, champ divinité, médaillon parchemin + icône, ATK/PV en bas
function J1(m,dk,a,p,o={}){const d=KD[dk],rim=m==='i'?'kIv':'kEb',st=m==='i'?'#4a3a24':'#000';
let s=shadowK+`<circle cx="50" cy="50" r="45" fill="url(#${rim})" stroke="${st}" stroke-width="1.4"/><circle cx="50" cy="50" r="40.5" fill="none" stroke="${m==='i'?'#a8935f':'#5a4a3e'}" stroke-width=".9"/>`;
s+=`<circle cx="50" cy="50" r="37" fill="${d.b}" stroke="${INKK}" stroke-width="1.2"/><circle cx="50" cy="50" r="37" fill="url(#kSh)"/>`;
s+=`<circle cx="50" cy="46" r="24" fill="url(#kPar)" stroke="${d.d}" stroke-width="1.6"/>`;
s+=o.crown?crownC(50,46,30):ic(dk,50,46,34,d.b,'#e4d6b6');
if(o.mark)s+=star(50,10,o.mark,m);
return s+(a!=null?atkMed(21,79,13,a,false)+pvMed(79,79,13,p):'');}
// J2 — sceau de cire
function J2(m,dk,a,p,o={}){const d=KD[dk],rim=m==='i'?'#efe5cc':'#1a1410',st=m==='i'?'#4a3a24':'#000';
const blob=(r)=>{let pts=[];const n=18;for(let i=0;i<n;i++){const ang=i*2*Math.PI/n,rr=r*(1+((i*37)%7-3)*.012);pts.push([50+rr*Math.cos(ang),50+rr*Math.sin(ang)]);}let dd=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;for(let i=0;i<n;i++){const p0=pts[i],p1=pts[(i+1)%n],mx=(p0[0]+p1[0])/2,my=(p0[1]+p1[1])/2;dd+=` Q${p0[0].toFixed(1)} ${p0[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;}return dd+'Z';};
let s=shadowK+`<circle cx="50" cy="50" r="46.5" fill="${rim}" stroke="${st}" stroke-width="1.4"/>`;
s+=`<path d="${blob(42)}" fill="${d.b}" stroke="${INKK}" stroke-width="1.2"/><path d="${blob(42)}" fill="url(#kSh)"/>`;
s+=`<circle cx="50" cy="44" r="25" fill="none" stroke="${d.l}" stroke-opacity=".55" stroke-width="1.2"/><circle cx="50" cy="44" r="22" fill="${d.d}" opacity=".35"/>`;
s+=o.crown?crownC(50,44,28):`<g transform="translate(.8 .8)" opacity=".5">${ic(dk,50,44,32,'#000','#000')}</g>`+ic(dk,50,44,32,d.l,d.b);
if(o.mark)s+=star(50,9,o.mark,m);
if(a!=null){s+=`<path d="M14 72 Q14 64 22 64 L36 64 Q40 64 40 70 L40 80 Q40 86 34 86 L22 86 Q14 86 14 78Z" fill="url(#kIrn)" stroke="${INKK}" stroke-width="1.2"/>`+num(27,75,a,15)+`<path d="M86 72 Q86 64 78 64 L64 64 Q60 64 60 70 L60 80 Q60 86 66 86 L78 86 Q86 86 86 78Z" fill="url(#kRed)" stroke="${INKK}" stroke-width="1.2"/>`+num(73,75,p,15);}
return s;}
// J3 — portrait, ATK à gauche, PV à droite (3 et 9 heures)
function J3(m,dk,a,p,o={},id='x'){const d=KD[dk],rim=m==='i'?'kIv':'kEb',st=m==='i'?'#4a3a24':'#000';
let s=shadowK+`<defs><clipPath id="pc${id}"><circle cx="50" cy="50" r="33"/></clipPath><pattern id="ph${id}" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="3.5" stroke="${d.l}" stroke-width=".5" stroke-opacity=".25"/></pattern><radialGradient id="pg${id}" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="${d.b}"/><stop offset="1" stop-color="${d.d}"/></radialGradient></defs>`;
s+=`<circle cx="50" cy="50" r="45" fill="url(#${rim})" stroke="${st}" stroke-width="1.4"/><circle cx="50" cy="50" r="38.5" fill="${d.b}" stroke="${INKK}" stroke-width="1"/>`;
s+=`<g clip-path="url(#pc${id})"><rect x="10" y="10" width="80" height="80" fill="url(#pg${id})"/><rect x="10" y="10" width="80" height="80" fill="url(#ph${id})"/>${o.crown?crownC(50,50,34):ic(dk,50,50,40,d.l,d.d).replace(/<g /,'<g opacity=".55" ')}</g><circle cx="50" cy="50" r="33" fill="none" stroke="${INKK}" stroke-width="1.2"/>`;
if(o.mark)s+=star(50,10,o.mark,m);
return s+(a!=null?atkMed(11,50,11.5,a,false)+pvMed(89,50,11.5,p):'');}
// J4 — pièce frappée : bord crénelé, émail central, chiffres gravés sur le bord
function J4(m,dk,a,p,o={}){const d=KD[dk],metal=m==='i'?'kIv':'kEb',st=m==='i'?'#4a3a24':'#000',eng=m==='i'?'#3a2c1c':'#e4d6b6';
let teeth='';for(let i=0;i<48;i++){const ang=i*Math.PI/24;teeth+=`<line x1="${50+43*Math.cos(ang)}" y1="${50+43*Math.sin(ang)}" x2="${50+46*Math.cos(ang)}" y2="${50+46*Math.sin(ang)}" stroke="${st}" stroke-width=".8" opacity=".55"/>`;}
let s=shadowK+`<circle cx="50" cy="50" r="46" fill="url(#${metal})" stroke="${st}" stroke-width="1.4"/>${teeth}<circle cx="50" cy="50" r="42.5" fill="none" stroke="${st}" stroke-width=".8" opacity=".6"/>`;
s+=`<circle cx="50" cy="50" r="27" fill="${d.b}" stroke="${INKK}" stroke-width="1.4"/><circle cx="50" cy="50" r="27" fill="url(#kSh)"/><circle cx="50" cy="50" r="23.5" fill="none" stroke="${d.l}" stroke-opacity=".5" stroke-width=".8"/>`;
s+=o.crown?crownC(50,50,30):ic(dk,50,50,32,'#e4d6b6',d.b);
if(o.mark)s+=star(50,12.5,o.mark,m);
if(a!=null){s+=atkMed(20,77,10,a,false)+pvMed(80,77,10,p);}
return s;}
function crownC(cx,cy,w){const k=w/40;return `<g transform="translate(${cx} ${cy}) scale(${k})"><path d="M-17 10 L-19 -12 L-8.5 -2 L0 -16 L8.5 -2 L19 -12 L17 10 Q0 14 -17 10Z" fill="url(#kGol)" stroke="${INKK}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="0" cy="-16.5" r="2.6" fill="url(#kGol)" stroke="${INKK}"/><circle cx="-19" cy="-12.5" r="2.2" fill="url(#kGol)" stroke="${INKK}"/><circle cx="19" cy="-12.5" r="2.2" fill="url(#kGol)" stroke="${INKK}"/><rect x="-15" y="3" width="30" height="3.5" fill="#7a4b22" opacity=".6"/></g>`;}
function star(cx,cy,mk,m){const p=`<path transform="translate(${cx} ${cy}) scale(.9)" d="M0 -6 L2 -2 L6 -1.5 L3 1.5 L4 5.5 L0 3.5 L-4 5.5 L-3 1.5 L-6 -1.5 L-2 -2Z"`;return mk==='vrai'?`${p} fill="url(#kGol)" stroke="${INKK}" stroke-width="1"/>`:`${p} fill="${m==='i'?'#efe5cc':'#1a1410'}" stroke="${m==='i'?INKK:'#e4d6b6'}" stroke-width="1.3"/>`;}
function tok(x,y,size,inner){return `<g transform="translate(${x-size/2} ${y-size/2}) scale(${size/100})">${inner}</g>`;}
function ktiles(x,y,c,r,sz){let s='';for(let j=0;j<r;j++)for(let i=0;i<c;i++)s+=`<rect x="${x+i*sz}" y="${y+j*sz}" width="${sz}" height="${sz}" fill="${(i+j)%2?'#d3c093':'#eadfc2'}"/>`;for(let k=1;k<c;k++)s+=`<line x1="${x+k*sz}" y1="${y}" x2="${x+k*sz}" y2="${y+r*sz}" stroke="#7a4b22" stroke-width=".5"/>`;for(let k=1;k<r;k++)s+=`<line x1="${x}" y1="${y+k*sz}" x2="${x+c*sz}" y2="${y+k*sz}" stroke="#7a4b22" stroke-width=".5"/>`;return s+`<rect x="${x}" y="${y}" width="${c*sz}" height="${r*sz}" fill="none" stroke="#1e1712" stroke-width="1.4"/>`;}
// J3 inversé : bordure = divinité, intérieur = joueur
function J3i(m,dk,a,p,o={},id='x',mode='icone'){const d=KD[dk],inner=m==='i'?'kIv':'kEb',st=m==='i'?'#4a3a24':'#000';
const rimFill=o.crown?'url(#kGol)':d.b;
let s=shadowK+`<defs><clipPath id="qc${id}"><circle cx="50" cy="50" r="34"/></clipPath><pattern id="qh${id}" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="3.2" stroke="${m==='i'?'#5a4630':'#e4d6b6'}" stroke-width=".55" stroke-opacity="${m==='i'?.28:.18}"/></pattern></defs>`;
s+=`<circle cx="50" cy="50" r="45" fill="${rimFill}" stroke="${INKK}" stroke-width="1.4"/><circle cx="50" cy="50" r="45" fill="url(#kSh)"/><circle cx="50" cy="50" r="41.5" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".9"/>`;
s+=`<circle cx="50" cy="50" r="35.5" fill="${INKK}"/><circle cx="50" cy="50" r="34" fill="url(#${inner})"/>`;
if(o.crown)s+=crownC(50,51,36);
else if(mode==='icone')s+=ic(dk,50,49,42,m==='i'?d.b:d.l,m==='i'?'#efe5cc':'#33281f');
else s+=`<g clip-path="url(#qc${id})"><rect x="14" y="14" width="72" height="72" fill="url(#qh${id})"/>${ic(dk,50,52,52,m==='i'?'#5a4630':'#e4d6b6',m==='i'?'#e8dbbb':'#33281f').replace('<g ','<g opacity=".38" ')}</g>`;
s+=`<circle cx="50" cy="50" r="34" fill="none" stroke="${st}" stroke-width="1"/>`;
if(o.mark)s+=star(50,10,o.mark,m);
return s+(a!=null?atkMed(11,50,11.5,a,false)+pvMed(89,50,11.5,p):'');}
