const SEP='#7a4b22',INK='#1e1712';
let rs=7;const rnd=()=>{rs=rs*16807%2147483647;return (rs-1)/2147483646;};
const BD=`<defs>
<filter id="pgr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .2 0 0 0 0 .1 0 0 0 .28 0"/></filter>
<filter id="stn" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .08 0 0 0 0 .06 0 0 0 .45 0"/></filter>
<filter id="felt" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .12 0"/></filter>
<radialGradient id="vig2" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#5a3c14" stop-opacity="0"/><stop offset="1" stop-color="#5a3c14" stop-opacity=".35"/></radialGradient>
<radialGradient id="hol" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#0d0805"/><stop offset=".75" stop-color="#2a1b10"/><stop offset="1" stop-color="#6b4a2e"/></radialGradient>
<radialGradient id="holR" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#0d0805"/><stop offset=".75" stop-color="#2a1b10"/><stop offset="1" stop-color="#b08a3a"/></radialGradient>
<pattern id="wood2" width="400" height="20" patternUnits="userSpaceOnUse"><rect width="400" height="20" fill="#3d2a19"/><path d="M0 5 Q100 2 200 6 T400 5 M0 14 Q120 17 240 12 T400 15" stroke="#2c1d10" stroke-width="2" fill="none"/></pattern>
<pattern id="hatchW" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${SEP}" stroke-width=".9" stroke-opacity=".28"/></pattern>
</defs>`;
const c=36,m=20,bh=34,W=8*c,FW=W+2*m,FH=W+2*m+2*bh+8;
function pieces(bx,by,oy){let s='';
[[3,7,'i','u',3,5,null,'vrai'],[5,6,'i','u',3,5,null,'faux'],[1,6,'i','k',2,4,['riposte']],[6,7,'i','f',1,5,['bouclier','vol']],[2,4,'i','r',4,2,['ancre']],[4,0,'e','u',3,5,null],[1,1,'e','u',3,5,null],[3,1,'e','h',4,2,['double','explosif']],[6,0,'e','k',3,2,[]],[5,3,'e','h',2,3,['rapide']]].forEach(([i,j,mm,dk,a,p,kw,mk])=>{s+=tok(bx+i*c+c/2,by+j*c+c/2,c*.9,kw?JK(mm,dk,a,p,kw):JK(mm,dk,a,p,[],{crown:1,mark:mk||null}));});
[[2,'b','i','f',2,10,['bouclier']],[4,'b','i','k',1,5,[]],[5,'t','e','h',3,15,['explosif']],[1,'t','e','r',1,5,['ancre']]].forEach(([i,r,mm,dk,lv,pv,kw])=>{const y=r==='t'?oy+m+bh/2-4:by+W+8+bh/2;s+=tok(bx+i*c+c/2,y,c*.86,JB(mm,dk,lv,pv,kw,'pips'));});
return s;}
function slots(bx,y,fn){let s='';for(let i=0;i<8;i++)s+=fn(bx+i*c+3,y,c-6,bh-6);return s;}
function carte(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" fill="#e4d6b6"/><rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" filter="url(#pgr)"/>`;
for(let k=0;k<9;k++){let d=`M${ox} ${oy+40+k*42}`;for(let x=0;x<=FW-40;x+=40)d+=` Q${ox+x+20} ${oy+40+k*42+(rnd()*24-12)} ${ox+x+40} ${oy+40+k*42+(rnd()*16-8)}`;s+=`<path d="${d}" fill="none" stroke="${SEP}" stroke-opacity=".14" stroke-width="1"/>`;}
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" fill="url(#vig2)"/><rect x="${ox+4}" y="${oy+4}" width="${FW-8}" height="${FH-8}" fill="none" stroke="${SEP}" stroke-width="1.2"/><rect x="${ox+8}" y="${oy+8}" width="${FW-16}" height="${FH-16}" fill="none" stroke="${SEP}" stroke-width=".5"/>`;
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${2*c}" fill="url(#hatchW)"/><rect x="${bx}" y="${by+6*c}" width="${W}" height="${2*c}" fill="${SEP}" opacity=".08"/>`;
for(let k=0;k<=8;k++){s+=`<line x1="${bx+k*c}" y1="${by}" x2="${bx+k*c}" y2="${by+W}" stroke="${SEP}" stroke-width="${k%8?.5:1.4}" stroke-dasharray="${k%8?'2 3':'0'}"/><line x1="${bx}" y1="${by+k*c}" x2="${bx+W}" y2="${by+k*c}" stroke="${SEP}" stroke-width="${k%8?.5:1.4}" stroke-dasharray="${k%8?'2 3':'0'}"/>`;}
for(let j=1;j<8;j++)for(let i=1;i<8;i++)s+=`<path d="M${bx+i*c-3} ${by+j*c} h6 M${bx+i*c} ${by+j*c-3} v6" stroke="${INK}" stroke-width=".9" opacity=".55"/>`;
s+=`<line x1="${bx}" y1="${by+2*c}" x2="${bx+W}" y2="${by+2*c}" stroke="${INK}" stroke-width="1.4"/><line x1="${bx}" y1="${by+6*c}" x2="${bx+W}" y2="${by+6*c}" stroke="${INK}" stroke-width="1.4"/>`;
s+=slots(bx,oy+m-2,(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${SEP}" stroke-width=".9" stroke-dasharray="3 2"/>`)+slots(bx,by+W+10,(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${SEP}" stroke-width=".9" stroke-dasharray="3 2"/>`);
const rose=(x,y)=>`<g transform="translate(${x} ${y})" fill="${SEP}" opacity=".7"><path d="M0 -12 L3 0 L0 12 L-3 0Z"/><path d="M-12 0 L0 -3 L12 0 L0 3Z" opacity=".6"/><circle r="2" fill="#e4d6b6" stroke="${SEP}"/></g>`;
return s+rose(ox+FW-22,oy+FH-22)+pieces(bx,by,oy);}
function dalles(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="#26221e"/>`;
for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd(),base=[[109,102,92],[122,114,102],[98,92,84],[116,106,92],[104,98,90]][Math.floor(t*5)],dz=j<2?-14:j>5?14:0;const col=`rgb(${base[0]+dz},${base[1]+dz},${base[2]+dz-4})`;const rot=(rnd()-.5)*2.4,ins=1.6+rnd()*1.2;
s+=`<g transform="rotate(${rot.toFixed(2)} ${bx+i*c+c/2} ${by+j*c+c/2})"><rect x="${bx+i*c+ins}" y="${by+j*c+ins}" width="${c-2*ins}" height="${c-2*ins}" rx="${2+rnd()*3}" fill="${col}"/><path d="M${bx+i*c+ins} ${by+j*c+c-ins-3} V${by+j*c+ins+3} Q${bx+i*c+ins} ${by+j*c+ins} ${bx+i*c+ins+3} ${by+j*c+ins} H${bx+i*c+c-ins-3}" stroke="#fff" stroke-opacity=".14" fill="none"/></g>`;}
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${W}" filter="url(#stn)"/>`;
s+=`<path d="M${bx-2} ${by+2*c} H${bx+W+2} M${bx-2} ${by+6*c} H${bx+W+2}" stroke="#c9b78f" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>`;
const al=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#1a1714" stroke="#5a544b" stroke-width="1.2"/>`;
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="none" stroke="#5a544b" stroke-width="3"/>`+slots(bx,oy+m-2,al)+slots(bx,by+W+10,al);
return s+pieces(bx,by,oy);}
function alveoles(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="10" fill="url(#wood2)"/><rect x="${ox+6}" y="${oy+6}" width="${FW-12}" height="${FH-12}" rx="7" fill="none" stroke="#1d130a" stroke-width="2"/><rect x="${ox+9}" y="${oy+9}" width="${FW-18}" height="${FH-18}" rx="5" fill="none" stroke="#6b4a2e" stroke-width=".8"/>`;
for(let j=0;j<8;j++)for(let i=0;i<8;i++){const cx=bx+i*c+c/2,cy=by+j*c+c/2,zone=j<2||j>5;s+=`<circle cx="${cx}" cy="${cy}" r="${c*.44}" fill="url(#${zone?'holR':'hol'})"/><circle cx="${cx}" cy="${cy}" r="${c*.44}" fill="none" stroke="${zone?'#b08a3a':'#7a5a3a'}" stroke-width="${zone?1.2:.7}"/>`;}
for(let k=1;k<8;k++)for(let j=1;j<8;j++)s+=`<circle cx="${bx+k*c}" cy="${by+j*c}" r="1.3" fill="#7a5a3a"/>`;
const sq=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#120b06" stroke="#b08a3a" stroke-width="1"/>`;
s+=slots(bx,oy+m-2,sq)+slots(bx,by+W+10,sq);
return s+pieces(bx,by,oy);}
function tapis(ox,oy){const bx=ox+m,by=oy+m+bh+4,G='#b08a3a';let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="4" fill="#1f1a16"/><rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="4" filter="url(#felt)"/>`;
s+=`<rect x="${ox+7}" y="${oy+7}" width="${FW-14}" height="${FH-14}" fill="none" stroke="${G}" stroke-width="1.2" stroke-dasharray="4 2"/><rect x="${ox+11}" y="${oy+11}" width="${FW-22}" height="${FH-22}" fill="none" stroke="${G}" stroke-width=".5" stroke-opacity=".6"/>`;
for(let k=0;k<=8;k++)s+=`<line x1="${bx+k*c}" y1="${by}" x2="${bx+k*c}" y2="${by+W}" stroke="${G}" stroke-width="${k%8?.9:1.6}" stroke-dasharray="${k%8?'3 2.5':'5 2'}" stroke-opacity="${k%8?.6:1}"/><line x1="${bx}" y1="${by+k*c}" x2="${bx+W}" y2="${by+k*c}" stroke="${G}" stroke-width="${k%8?.9:1.6}" stroke-dasharray="${k%8?'3 2.5':'5 2'}" stroke-opacity="${k%8?.6:1}"/>`;
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${2*c}" fill="#000" opacity=".25"/><rect x="${bx}" y="${by+6*c}" width="${W}" height="${2*c}" fill="#e4d6b6" opacity=".06"/>`;
const fl=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="${G}" stroke-width="1"><path d="M0 0 Q10 -2 14 -10 M0 0 Q-2 10 -10 14 M0 0 L8 8"/><circle cx="8" cy="8" r="2" fill="${G}"/></g>`;
s+=fl(ox+14,oy+14,0)+fl(ox+FW-14,oy+14,90)+fl(ox+FW-14,oy+FH-14,180)+fl(ox+14,oy+FH-14,270);
const em=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" stroke="${G}" stroke-width="1" stroke-dasharray="2.5 2"/>`;
s+=slots(bx,oy+m-2,em)+slots(bx,by+W+10,em);
return s+pieces(bx,by,oy);}

const rose=(x,y,col,op=.7)=>`<g transform="translate(${x} ${y})" fill="${col}" opacity="${op}"><path d="M0 -13 L3.2 0 L0 13 L-3.2 0Z"/><path d="M-13 0 L0 -3.2 L13 0 L0 3.2Z" opacity=".6"/><circle r="2.2" fill="none" stroke="${col}"/></g>`;
const contours=(ox,oy,w,h,col,op)=>{let s='';for(let k=0;k<Math.floor(h/42);k++){let d=`M${ox} ${oy+30+k*42}`;for(let x=0;x<=w-40;x+=40)d+=` Q${ox+x+20} ${oy+30+k*42+(rnd()*24-12)} ${ox+x+40} ${oy+30+k*42+(rnd()*16-8)}`;s+=`<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="1"/>`;}return s;};
function slab(x,y,w,h,col,hl){const rot=(rnd()-.5)*2.2,ins=1.6+rnd()*1.2;return `<g transform="rotate(${rot.toFixed(2)} ${x+w/2} ${y+h/2})"><rect x="${x+ins}" y="${y+ins}" width="${w-2*ins}" height="${h-2*ins}" rx="${2+rnd()*3}" fill="${col}"/><path d="M${x+ins} ${y+h-ins-3} V${y+ins+3} Q${x+ins} ${y+ins} ${x+ins+3} ${y+ins} H${x+w-ins-3}" stroke="${hl}" stroke-opacity=".25" fill="none"/></g>`;}
// M1 — dalles de grès gravées
function gres(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="#5e4e3a"/>`;
for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd(),b=[[214,199,164],[204,188,152],[222,208,176],[196,180,146],[210,194,158]][Math.floor(t*5)];s+=slab(bx+i*c,by+j*c,c,c,`rgb(${b[0]},${b[1]},${b[2]})`,'#fff');}
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${W}" filter="url(#pgr)"/><rect x="${bx}" y="${by}" width="${W}" height="${2*c}" fill="url(#hatchW)"/><rect x="${bx}" y="${by+6*c}" width="${W}" height="${2*c}" fill="${SEP}" opacity=".1"/>`;
s+=contours(bx,by,W,W,SEP,.18);
for(let j=1;j<8;j++)for(let i=1;i<8;i++)s+=`<path d="M${bx+i*c-3} ${by+j*c} h6 M${bx+i*c} ${by+j*c-3} v6" stroke="${INK}" stroke-width="1" opacity=".5"/>`;
s+=`<path d="M${bx} ${by+2*c} H${bx+W} M${bx} ${by+6*c} H${bx+W}" stroke="${INK}" stroke-width="1.5"/>`;
const al=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#3a2f22" stroke="#a8936a" stroke-width="1"/>`;
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="none" stroke="#2e251a" stroke-width="3"/>`+slots(bx,oy+m-2,al)+slots(bx,by+W+10,al)+rose(ox+FW-18,oy+FH-17,'#e4d6b6',.6);
return s+pieces(bx,by,oy);}
// M2 — carte posée sur la table de pierre
function carteSurPierre(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="#26221e"/>`;
s+=`<defs><clipPath id="cps"><rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6"/></clipPath></defs><g clip-path="url(#cps)">`;const sw=FW/6;for(let j=0;j<Math.ceil(FH/38);j++)for(let i=0;i<6;i++){const t=rnd(),v=88+Math.floor(t*30);s+=slab(ox+i*sw,oy+j*38,sw,38,`rgb(${v},${v-6},${v-14})`,'#fff');}s+=`</g>`;
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" filter="url(#stn)"/>`;
s+=`<rect x="${bx-8}" y="${by-8}" width="${W+16}" height="${W+16}" fill="#000" opacity=".35" transform="translate(3 4)"/><rect x="${bx-8}" y="${by-8}" width="${W+16}" height="${W+16}" fill="#e4d6b6"/><rect x="${bx-8}" y="${by-8}" width="${W+16}" height="${W+16}" filter="url(#pgr)"/><rect x="${bx-8}" y="${by-8}" width="${W+16}" height="${W+16}" fill="url(#vig2)"/>`;
s+=contours(bx-8,by-8,W+16,W+16,SEP,.14);
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${2*c}" fill="url(#hatchW)"/><rect x="${bx}" y="${by+6*c}" width="${W}" height="${2*c}" fill="${SEP}" opacity=".08"/>`;
for(let k=0;k<=8;k++)s+=`<line x1="${bx+k*c}" y1="${by}" x2="${bx+k*c}" y2="${by+W}" stroke="${SEP}" stroke-width="${k%8?.5:1.3}" stroke-dasharray="${k%8?'2 3':'0'}"/><line x1="${bx}" y1="${by+k*c}" x2="${bx+W}" y2="${by+k*c}" stroke="${SEP}" stroke-width="${k%8?.5:1.3}" stroke-dasharray="${k%8?'2 3':'0'}"/>`;
s+=`<path d="M${bx} ${by+2*c} H${bx+W} M${bx} ${by+6*c} H${bx+W}" stroke="${INK}" stroke-width="1.4"/>`;
[[bx-8,by-8],[bx+W+8,by-8],[bx-8,by+W+8],[bx+W+8,by+W+8]].forEach(([x,y])=>s+=`<circle cx="${x}" cy="${y}" r="5.5" fill="#7d1f28" stroke="#431015"/><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#c9a196" stroke-opacity=".6" stroke-width=".7"/>`);
const al=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#161310" stroke="#5a544b" stroke-width="1.2"/>`;
s+=slots(bx,oy+m-2,al)+slots(bx,by+W+10,al)+rose(bx+W-14,by+W-14,SEP,.55);
return s+pieces(bx,by,oy);}
// M3 — pavés de parchemin sur mortier sombre
function paves(ox,oy){const bx=ox+m,by=oy+m+bh+4;let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="#2a221b"/><rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" filter="url(#stn)"/>`;
for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd(),b=[[233,220,189],[226,212,178],[220,205,170],[230,216,184]][Math.floor(t*4)];s+=slab(bx+i*c,by+j*c,c,c,`rgb(${b[0]},${b[1]},${b[2]})`,'#fff');}
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${W}" filter="url(#pgr)"/><rect x="${bx}" y="${by}" width="${W}" height="${2*c}" fill="url(#hatchW)"/><rect x="${bx}" y="${by+6*c}" width="${W}" height="${2*c}" fill="${SEP}" opacity=".1"/>`;
s+=`<path d="M${bx-3} ${by+2*c} H${bx+W+3} M${bx-3} ${by+6*c} H${bx+W+3}" stroke="#c9a14a" stroke-width="1.8" stroke-dasharray="1 4" stroke-linecap="round"/>`;
const al=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#e4d6b6" fill-opacity=".15" stroke="#b9a57c" stroke-width="1" stroke-dasharray="3 2"/>`;
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="none" stroke="#5a4a3a" stroke-width="3"/>`+slots(bx,oy+m-2,al)+slots(bx,by+W+10,al);
return s+pieces(bx,by,oy);}
// M4 — dalles sombres gravées d'une carte
function dallesGravees(ox,oy){const bx=ox+m,by=oy+m+bh+4,G='#c9a96a';let s=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="#1e1b18"/>`;
for(let j=0;j<8;j++)for(let i=0;i<8;i++){const t=rnd(),v=[78,86,72,82,90][Math.floor(t*5)],dz=j<2?-8:j>5?8:0;s+=slab(bx+i*c,by+j*c,c,c,`rgb(${v+dz},${v-4+dz},${v-10+dz})`,'#fff');}
s+=`<rect x="${bx}" y="${by}" width="${W}" height="${W}" filter="url(#stn)"/>`+contours(bx,by,W,W,G,.22);
for(let j=1;j<8;j++)for(let i=1;i<8;i++)s+=`<path d="M${bx+i*c-3} ${by+j*c} h6 M${bx+i*c} ${by+j*c-3} v6" stroke="${G}" stroke-width="1" opacity=".6"/>`;
s+=`<path d="M${bx-2} ${by+2*c} H${bx+W+2} M${bx-2} ${by+6*c} H${bx+W+2}" stroke="${G}" stroke-width="1.4" stroke-dasharray="6 3"/>`;
const al=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#141210" stroke="${G}" stroke-opacity=".7" stroke-width="1"/>`;
s+=`<rect x="${ox}" y="${oy}" width="${FW}" height="${FH}" rx="6" fill="none" stroke="#4a4038" stroke-width="3"/><rect x="${ox+6}" y="${oy+6}" width="${FW-12}" height="${FH-12}" rx="4" fill="none" stroke="${G}" stroke-opacity=".4" stroke-width=".8"/>`+slots(bx,oy+m-2,al)+slots(bx,by+W+10,al)+rose(ox+FW-18,oy+FH-17,G,.7);
return s+pieces(bx,by,oy);}

const UI={bg:'#15110e',par:'#e4d6b6',parL:'#efe5cc',sep:'#7a4b22',ink:'#1e1712',gold:'#c9a96a'};
function bgScreen(w,h){return `<defs><radialGradient id="scrV" cx=".5" cy=".45" r=".75"><stop offset=".45" stop-color="#2a211a"/><stop offset="1" stop-color="#0b0807"/></radialGradient><filter id="scrN" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .4 0 0 0 0 .3 0 0 0 .06 0"/></filter></defs><rect width="${w}" height="${h}" fill="url(#scrV)"/><rect width="${w}" height="${h}" filter="url(#scrN)"/>`;}
function boardAt(x,y,sc,hl){let s=`<g transform="translate(${x} ${y}) scale(${sc})">`+dallesGravees(0,0);
if(hl){const bx=m,by=m+bh+4;hl.mv.forEach(([i,j])=>s+=`<rect x="${bx+i*c+2}" y="${by+j*c+2}" width="${c-4}" height="${c-4}" rx="3" fill="#42612a" fill-opacity=".45" stroke="#8fbf5a" stroke-width="1.4"/>`);hl.at.forEach(([i,j])=>s+=`<rect x="${bx+i*c+2}" y="${by+j*c+2}" width="${c-4}" height="${c-4}" rx="3" fill="#7d1f28" fill-opacity=".45" stroke="#e0675c" stroke-width="1.4"/>`);
const [si,sj]=hl.sel;s+=`<circle cx="${bx+si*c+c/2}" cy="${by+sj*c+c/2}" r="${c*.52}" fill="none" stroke="#f4dd96" stroke-width="2.2"/><circle cx="${bx+si*c+c/2}" cy="${by+sj*c+c/2}" r="${c*.58}" fill="none" stroke="#f4dd96" stroke-opacity=".4" stroke-width="3"/>`;}
return s+`</g>`;}
function panel(x,y,w,h,title){let s=`<rect x="${x+3}" y="${y+4}" width="${w}" height="${h}" rx="6" fill="#000" opacity=".4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${UI.par}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" filter="url(#pgr)"/><rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}" rx="4" fill="none" stroke="${UI.sep}" stroke-width=".9"/>`;
if(title)s+=`<text x="${x+14}" y="${y+24}" style="${F1}font-size:15px;letter-spacing:1px;fill:${UI.ink}">${title}</text><line x1="${x+12}" y1="${y+32}" x2="${x+w-12}" y2="${y+32}" stroke="${UI.sep}" stroke-width=".6"/>`;return s;}
function phases(x,y,w,cur,compact,lc){lc=lc||UI.parL;const P=['Revenu +1 $','Pioche','Début de tour','Jouer des cartes','Déplacer et attaquer','Actifs','Défausse'];let s='';
if(compact){const sw=w/7;P.forEach((p,i)=>{const cx=x+i*sw+sw/2,on=i===cur,done=i<cur;s+=`<circle cx="${cx}" cy="${y}" r="${on?11:8}" fill="${on?'url(#kBrz)':done?'#7a4b22':'#efe5cc'}" stroke="${UI.ink}" stroke-width="1"/><text x="${cx}" y="${y+4}" text-anchor="middle" style="${F2}font-weight:700;font-size:${on?12:10}px;fill:${on||done?'#efe5cc':UI.ink}">${i}</text>`;if(i<6)s+=`<line x1="${cx+(on?11:8)}" y1="${y}" x2="${cx+sw-8}" y2="${y}" stroke="${UI.gold}" stroke-opacity=".6"/>`;});s+=`<text x="${x+cur*sw+sw/2}" y="${y+28}" text-anchor="middle" style="${F1}font-size:13px;fill:${lc}">${P[cur]}</text>`;return s;}
P.forEach((p,i)=>{const yy=y+i*27,on=i===cur,done=i<cur;s+=`${on?`<rect x="${x-6}" y="${yy-15}" width="${w+12}" height="24" rx="3" fill="#7a4b22" fill-opacity=".18"/>`:''}<circle cx="${x+10}" cy="${yy-3}" r="9" fill="${on?'url(#kBrz)':done?'#7a4b22':'#efe5cc'}" stroke="${UI.ink}"/><text x="${x+10}" y="${yy+1}" text-anchor="middle" style="${F2}font-weight:700;font-size:11px;fill:${on||done?'#efe5cc':UI.ink}">${i}</text><text x="${x+28}" y="${yy+2}" style="${F2}font-size:15px;${on?'font-weight:700;':''}fill:${done?'#8a744c':UI.ink}">${p}</text>`;});return s;}
function journal(x,y,lines){return lines.map((l,i)=>`<text x="${x}" y="${y+i*21}" style="${F2}font-size:14px;fill:${i===lines.length-1?UI.ink:'#5a4630'}">${l}</text>`).join('');}
function resources(x,y,gold,fav,r=15,gap=38,col){let s=coin(x,y,r,gold);['k','h','f','r'].forEach((k,i)=>s+=seal(x+gap*(i+1)+6,y,r,k,fav[i]));return s;}
function pile(x,y,k,n,sc=.2){let s='';for(let i=3;i>=1;i--)s+=`<rect x="${x+i*2.2}" y="${y-i*2.2}" width="${320*sc}" height="${448*sc}" rx="${15*sc}" fill="#0c0908" stroke="#000" stroke-opacity=".6"/>`;s+=back('pl'+k+x,k,x,y,sc);s+=`<rect x="${x+320*sc/2-17}" y="${y+448*sc-12}" width="34" height="20" rx="10" fill="${UI.ink}" stroke="${UI.gold}"/><text x="${x+320*sc/2}" y="${y+448*sc+3}" text-anchor="middle" style="${F2}font-weight:700;font-size:13px;fill:${UI.parL}">${n}</text>`;return s;}
function graveyard(x,y,w,h,n,label){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#0c0908" stroke="${UI.gold}" stroke-opacity=".5" stroke-dasharray="4 3"/><g transform="translate(${x+w/2-14} ${y+h/2-22}) scale(.28)">${gothSkull('#5a4e44','#0c0908')}</g><text x="${x+w/2}" y="${y+h-18}" text-anchor="middle" style="${F2}font-weight:700;font-size:14px;fill:${UI.parL}">${n}</text><text x="${x+w/2}" y="${y+h-4}" text-anchor="middle" style="${F2}font-style:italic;font-size:11px;fill:#a8936a">${label}</text>`;}
function hand(cx,y,sc,list,spread,rot){let s='';const n=list.length;list.forEach((k,i)=>{const t=i-(n-1)/2,a=t*rot,x=cx+t*spread-160*sc,yy=y+Math.abs(t)*Math.abs(t)*3*(rot?1:0)+(i===2?-28:0);s+=`<g transform="rotate(${a} ${x+160*sc} ${yy+448*sc})">${card(x,yy,sc,'h'+i+cx,CARDS[k])}</g>`;});return s;}
function oppHand(cx,y,sc,keys,spread){let s='';const n=keys.length;keys.forEach((k,i)=>{const t=i-(n-1)/2;s+=`<g transform="rotate(${180+t*4} ${cx+t*spread} ${y})">${back('oh'+i,k,cx+t*spread-160*sc,y-448*sc*.1,sc)}</g>`;});return s;}
function button(x,y,w,h,label,main){return `<rect x="${x+2}" y="${y+3}" width="${w}" height="${h}" rx="4" fill="#000" opacity=".4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${main?'url(#kBrz)':'#2a211a'}" stroke="${main?UI.ink:UI.gold}" stroke-width="1.2"/><rect x="${x+3}" y="${y+3}" width="${w-6}" height="${h-6}" rx="3" fill="none" stroke="#f4dd96" stroke-opacity="${main?.45:.25}"/><text x="${x+w/2}" y="${y+h/2+6}" text-anchor="middle" style="${F1}font-size:17px;letter-spacing:1px;fill:${main?'#fff4dc':UI.parL}">${label}</text>`;}
function timer(cx,cy,r,txt,frac){const a=frac*2*Math.PI;const x2=cx+r*Math.sin(a),y2=cy-r*Math.cos(a);return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0c0908" stroke="${UI.gold}" stroke-opacity=".4" stroke-width="3"/><path d="M${cx} ${cy-r} A${r} ${r} 0 ${frac>.5?1:0} 1 ${x2} ${y2}" fill="none" stroke="#f4dd96" stroke-width="3.5"/><text x="${cx}" y="${cy+6}" text-anchor="middle" style="${F2}font-weight:700;font-size:17px;fill:${UI.parL}">${txt}</text>`;}
function playerTag(x,y,name,mat,active,col){mat=(mat===1||mat==='i')?'i':'e';col=col||UI.parL;return `<circle cx="${x+12}" cy="${y}" r="11" fill="url(#${mat==='i'?'kIv':'kEb'})" stroke="${active?'#f4dd96':UI.gold}" stroke-width="${active?2.2:1}"/><text x="${x+30}" y="${y+6}" style="${F1}font-size:17px;letter-spacing:.5px;fill:${col}">${name}</text>`;}
const HL={sel:[2,4],mv:[[2,3],[1,4],[3,4],[2,5]],at:[[2,1],[2,2],[2,3],[0,4],[1,4],[3,4],[4,4],[2,5],[2,6]].filter(([i,j])=>!(Math.abs(i-2)+Math.abs(j-4)===1))};
const JR=['Tour 7 · Ébène pioche dans Héra','Ébène joue Extase sanglante','Ébène attaque C2 : −3 PV','Tour 8 · Vous gagnez 1 $','Vous piochez dans Renanda'];



const ACT=[{t:'Ancré. Blindé.',b:1},{br:1,ic:'a'},{t:'Actif :',b:1,act:1},{t:'payez 2 faveurs Renanda : déplacez ce pion d’une case, même s’il est Ancré.',act:1}];
const SEL=Object.assign({},CARDS.canon,{txt:ACT,hl:'hover'});
function glowAt(bx0,by0,sc,list,sq){let s=`<defs><filter id="gb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter></defs><g transform="translate(${bx0} ${by0}) scale(${sc})">`;
list.forEach(([x,y])=>{s+=sq?`<rect x="${x-c*.5}" y="${y-c*.5}" width="${c}" height="${c}" rx="6" fill="none" stroke="#f4dd96" stroke-width="3" filter="url(#gb)" opacity=".9"/><rect x="${x-c*.47}" y="${y-c*.47}" width="${c*.94}" height="${c*.94}" rx="5" fill="none" stroke="#f4dd96" stroke-width="1" opacity=".7"/>`:`<circle cx="${x}" cy="${y}" r="${c*.5}" fill="none" stroke="#f4dd96" stroke-width="3" filter="url(#gb)" opacity=".9"/><circle cx="${x}" cy="${y}" r="${c*.48}" fill="none" stroke="#f4dd96" stroke-width=".9" opacity=".7"/>`;});return s+`</g>`;}

const Wd=1280,Ht=800;let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Ht}" viewBox="0 0 ${Wd} ${Ht}">${KDEFS}${BDEF}${BD}${GDEFS}`+bgScreen(Wd,Ht)+`<defs><filter id="gb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter></defs>`;
const BTX=[{ic:'p'},{t:'Passif :',b:1},{t:'au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.'},{br:1,ic:'a'},{t:'Actif :',b:1,act:1},{t:'payez 2 faveurs Filitus pour soigner 2 PV à un pion allié.',act:1}];
s+=`<text x="40" y="34" style="${F1}font-size:17px;letter-spacing:1px;fill:#e9dcc4">Pion : utiliser son actif</text><text x="40" y="420" style="${F1}font-size:17px;letter-spacing:1px;fill:#e9dcc4">Bâtiment : l'améliorer</text>`;
[['ready','Actif disponible'],['hover','Au survol : cliquer pour activer'],['used','Déjà utilisé ce tour']].forEach(([h,l],i)=>{const x=40+i*250;s+=card(x,46,.72,'st'+i,Object.assign({},CARDS.canon,{txt:ACT,hl:h}))+`<text x="${x+115}" y="${46+340}" text-anchor="middle" style="${F2}font-style:italic;font-size:15px;fill:#c9b78f">${l}</text>`;});
[[2,'ready','Amélioration possible (Niv. III)'],[2,'hover','Au survol : cliquer pour améliorer'],[3,'none','Niveau maximum atteint']].forEach(([lv,u,l],i)=>{const x=40+i*250;s+=card(x,432,.72,'bt'+i,Object.assign({},CARDS.bosquet,{txt:BTX,lv:lv,up:u,hl:'ready'}))+`<text x="${x+115}" y="${432+340}" text-anchor="middle" style="${F2}font-style:italic;font-size:15px;fill:#c9b78f">${l}</text>`;});
const X0=830,T2=80;s+=`<text x="${X0}" y="34" style="${F1}font-size:17px;letter-spacing:1px;fill:#e9dcc4">Sur le plateau</text>`;
const tile=(x,y,col)=>`<rect x="${x}" y="${y}" width="${T2}" height="${T2}" rx="3" fill="${col}" stroke="#1e1b18" stroke-width="2"/>`;
s+=tile(X0,50,'#5a554e')+tile(X0+T2+20,50,'#615b53')+tile(X0,180,'#5f5952')+tile(X0+T2+20,180,'#666057');
s+=`<circle cx="${X0+T2/2}" cy="${50+T2/2}" r="37" fill="none" stroke="#f4dd96" stroke-width="4" filter="url(#gb)"/>`+tok(X0+T2/2,50+T2/2,68,JK('i','k',2,4,['riposte']))+tok(X0+T2*1.5+20,50+T2/2,68,JK('i','f',1,5,['bouclier']));
s+=`<rect x="${X0+6}" y="${186}" width="${T2-12}" height="${T2-12}" rx="8" fill="none" stroke="#f4dd96" stroke-width="4" filter="url(#gb)"/>`+tok(X0+T2/2,180+T2/2,66,JB('i','f',2,10,['bouclier'],'pips'))+tok(X0+T2*1.5+20,180+T2/2,66,JB('i','k',3,15,[],'pips'));
s+=`<text x="${X0+T2/2}" y="${50+T2+22}" text-anchor="middle" style="${F2}font-size:13px;fill:#c9b78f">actif disponible</text><text x="${X0+T2*1.5+20}" y="${50+T2+22}" text-anchor="middle" style="${F2}font-size:13px;fill:#c9b78f">actif utilisé</text>`;
s+=`<text x="${X0+T2/2}" y="${180+T2+22}" text-anchor="middle" style="${F2}font-size:13px;fill:#c9b78f">améliorable</text><text x="${X0+T2*1.5+20}" y="${180+T2+22}" text-anchor="middle" style="${F2}font-size:13px;fill:#c9b78f">niveau max</text>`;
['1. Un pion ou un bâtiment qui peut','encore agir ce tour brille légèrement.','2. On le sélectionne : sa carte','s’affiche en grand à gauche.','3. On clique sur l’icône Actif, ou sur','le niveau suivant pour un bâtiment.','4. Une fois utilisé, l’actif s’éteint','jusqu’au tour suivant.'].forEach((t,i)=>s+=`<text x="${X0}" y="${340+i*24+Math.floor(i/2)*12}" style="${F2}font-size:16px;fill:${i%2?'#c9b78f':'#e9dcc4'}">${t}</text>`);
s+=`</svg>`;