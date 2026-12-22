import fs from 'fs';
const T='src/themes/Updraft/';
const media=fs.readFileSync('src/themes/Slipstream/src/Media.xaml','utf8');
const ic=(n,s=16,w=2)=>{const m=media.match(new RegExp(`x:Key="Icon${n}">([^<]+)<`));return `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${m[1]}"/></svg>`};
// The ring sprite, read from the theme so the previews and the XAML can never differ.
const common=fs.readFileSync(T+'src/Common.xaml','utf8');
const rg=k=>common.match(new RegExp(`x:Key="LocalRing${k}Geometry">([^<]+)<`))[1];
const RC=[['A','--up-gold'],['C','--up-gold-deep'],['B','--up-white']];
const ring=(s,fr=1)=>`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" shape-rendering="crispEdges" fill-rule="evenodd"><g transform="translate(12 0) scale(${fr} 1) translate(-12 0)">${RC.map(([k,c])=>`<path d="${rg(k)}" fill="var(${c})"/>`).join('')}</g></svg>`;
const rings=(st,h=24)=>`<svg style="position:absolute;${st}" width="${h*7}" height="${h}" viewBox="0 0 168 24" shape-rendering="crispEdges">${RC.map(([k,c])=>`<path d="${rg('Row'+k)}" fill="var(${c})"/>`).join('')}<path d="${common.match(/x:Key="LocalRingSparkGeometry">([^<]+)</)[1]}" fill="var(--up-white)"/></svg>`;
const geo=k=>common.match(new RegExp(`x:Key="Local${k}Geometry">([^<]+)<`))[1];
let tid=0;const tiles=(st,w,h,L)=>{const id='t'+(tid++);return `<svg style="position:absolute;height:${h}px;${st}" width="100%" height="${h}" shape-rendering="crispEdges"><defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${L.map(([k,c,o=1])=>`<path d="${geo(k)}" fill="var(${c})" opacity="${o}"/>`).join('')}</pattern></defs><rect width="100%" height="${h}" fill="url(#${id})"/></svg>`};
const skyline=st=>tiles(st,480,96,[['HillsFar','--up-navy-deep',.22],['HillsNear','--up-navy-deep',.34]]);
const ground=st=>`<div style="position:absolute;height:32px;overflow:hidden;${st}">${checker('left:0;right:0;bottom:0;height:24px')}<div style="position:absolute;left:0;right:0;bottom:0;height:8px;background:var(--up-navy-deep);opacity:.4"></div>${tiles('left:0;top:0',32,14,[['GrassShade','--up-green-deep'],['GrassBody','--up-green'],['GrassShine','--up-green-hi']])}</div>`;
const studs='<b class="st" style="left:6px;top:6px"></b><b class="st" style="right:6px;top:6px"></b><b class="st" style="left:6px;bottom:6px"></b><b class="st" style="right:6px;bottom:6px"></b>';
const checker=(st,sq=8)=>`<div style="position:absolute;${st};background:repeating-conic-gradient(var(--up-blue-hi) 0 25%,var(--up-navy-deep) 0 50%) 0 0/${sq*2}px ${sq*2}px"></div>`;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
// A made-up pixel landscape: stepped hills, blocky clouds, turf on a checkerboard.
const scene=(W,H,P,seed,pal,opt={})=>{sd=seed;const cw=Math.ceil(W/P),ch=Math.ceil(H/P);let o=`<rect width="${W}" height="${H}" fill="var(${pal[0]})"/>`;
const R=(x,y,w,h,c)=>{o+=`<rect x="${x*P}" y="${y*P}" width="${w*P}" height="${h*P}" fill="var(${c})"/>`};
R(0,Math.round(ch*.42),cw,ch,pal[1]);
for(let i=0;i<(opt.clouds??3);i++){const x=Math.floor(rnd()*cw),y=2+Math.floor(rnd()*ch*.25),w=5+Math.floor(rnd()*7);R(x,y,w,1,'--up-white');R(x+1,y-1,w-3,1,'--up-white');R(x+2,y-2,Math.max(1,w-6),1,'--up-white')}
const hill=(base,amp,c,f)=>{const a=rnd()*6,b=rnd()*6;for(let x=0;x<cw;x+=2){const y=Math.round(base+amp*(Math.sin(x*f+a)+.5*Math.sin(x*f*2.3+b)));R(x,y,2,ch,c)}};
hill(ch*.55,ch*.09,pal[2],.09);hill(ch*.72,ch*.06,pal[3],.15);
const g=ch-(opt.ground??6);R(0,g,cw,1,'--up-green');for(let y=g+1;y<ch;y++)for(let x=0;x<cw;x+=2)R(x,y,2,1,((x/2+Math.floor((y-g-1)/2))%2)?pal[4]:pal[5]);
return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">${o}</svg>`};
const PAL=[['--up-sky','--up-soft','--up-blue-hi','--up-green-deep','--up-gold-deep','--up-amber'],['--up-navy-deep','--up-blue','--up-navy','--up-blue-deep','--up-blue-hi','--up-navy-deep'],['--up-amber','--up-gold-hi','--up-red-deep','--up-navy','--up-red','--up-white']];
const base=`*{box-sizing:border-box;margin:0;padding:0}body{width:1280px;height:720px;overflow:hidden;background:var(--up-blue);color:var(--up-white);font:14px var(--up-font-body);position:relative}
.i{display:block;flex:none}.h{font-family:var(--up-font-heading);font-weight:800;font-style:italic}.c{display:flex;align-items:center}
.st{position:absolute;width:4px;height:4px;background:var(--up-blue-hi)}.bv{box-shadow:inset 0 2px 0 color-mix(in srgb,var(--up-white) 20%,transparent),inset 0 -3px 0 color-mix(in srgb,var(--up-navy-deep) 32%,transparent)}
.pl{display:flex;align-items:center;justify-content:center;border-radius:var(--up-radius)}`;
// Game icons: a mirrored 8x8 sprite per game.
const kite=(a,b,s=24,seed=1)=>{sd=seed*7919+13;let o='';for(let y=1;y<7;y++)for(let x=1;x<4;x++)if(rnd()<.62){o+=`<rect x="${x}" y="${y}" width="1" height="1"/><rect x="${7-x}" y="${y}" width="1" height="1"/>`}return `<svg class="i" width="${s}" height="${s}" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="${a}"/><g fill="${b}">${o}</g></svg>`};
const L=[['--up-red','--up-white'],['--up-green-deep','--up-gold'],['--up-navy-deep','--up-sky'],['--up-gold','--up-red'],['--up-sky','--up-navy'],['--up-white','--up-blue']];
const games=['Breezeway','Cinder Trail','Copperline','Dandelion Dash','Galepost','Hollow Meridian','Kestrel Run','Lantern Shoals','Marble Orchard','Paper Comet','Quarry Nine','Skyhook Summer','Thistle & Thunder','Tumbledown','Windmill Kids'];
const sel=6,hov=9,run=3,off=[1,5,10,13];
const row=(g,i)=>`<div class="r ${i==sel?'s bv':i==hov?'hv':i==run?'rn':''} ${off.includes(i)?'off':''}">${i==sel?'<b class="tail"><u></u><u></u><u></u></b>':''}<span class="ic">${kite(`var(${L[i%6][0]})`,`var(${L[i%6][1]})`,20,i+3)}</span><span class="n">${g}</span>${i==run?`<span class="sock"><u></u><u></u><u></u></span>`:''}${i==hov?ic('Play',12,2.4):''}</div>`;
const sc=[0,1,2];const shot=i=>scene(200,112,4,[31,57,93][i],PAL[i],{clouds:i==1?0:2,ground:5});
const meta=[[['Completion Status','Playing',1],['Time Played','26h 40m'],['Last Played','Yesterday']],[['Community Score','<em style="color:var(--up-green)">88</em>'],['Critic Score','<em style="color:var(--up-amber)">71</em>']],[['Developer','Low Orbit',1],['Release Date','5/14/2025']],[['Genres','<i>Platformer</i><i>Racing</i>'],['Features','<i>Solo</i><i>Controller</i>']],[['Library','Steam',1],['Install Size','6.4 GB']]];
const det=`<!DOCTYPE html>
<!-- Updraft: Game Details view. Blue, gold and pixel rings; sample games and art are made up. -->
<html><head><meta charset="utf-8"><style>${base}
.rail{position:absolute;inset:0 auto 0 0;width:44px;background:var(--up-navy-deep);color:var(--up-soft)}
.rail>div:not([style]){width:44px;height:40px;display:flex;align-items:center;justify-content:center;position:relative}.rail>.menu:not([style]){height:52px}
.rail .on .pl{background:var(--up-gold);color:var(--up-navy-deep)}.rail .pl{width:34px;height:32px}
.top{position:absolute;left:44px;right:0;top:0;height:52px;display:flex;align-items:center;padding:0 0 0 12px;gap:6px;z-index:3}
.search{width:248px;height:32px;background:var(--up-navy-deep);border:1px solid var(--up-blue-hi);border-radius:var(--up-radius);padding:0 11px;gap:9px;color:var(--up-soft)}
.tb{width:36px;height:32px;position:relative}.tb.on{background:var(--up-gold);color:var(--up-navy-deep)}.tools{display:flex;gap:4px}.sep{width:1px;height:18px;background:var(--up-hairline);margin:0 4px}
.dot{position:absolute;right:5px;top:3px;width:9px;height:9px;background:var(--up-red);border-radius:0}
.badge{position:absolute;right:0;top:0;background:var(--up-coral);color:var(--up-navy-deep);font-size:10px;font-weight:600;padding:1px 5px;border-radius:3px}
.prog{margin-left:auto;margin-right:0;width:230px;height:32px;background:var(--up-navy);border:1px solid var(--up-blue-hi);border-radius:var(--up-radius);padding:0 10px;gap:8px;font-size:12px;position:relative;overflow:hidden}
.prog b{position:absolute;left:0;bottom:0;height:3px;width:58%;background:var(--up-gold)}
.win{display:flex;gap:2px;margin:0 6px 0 8px}.win .pl{width:40px;height:30px}
.list{position:absolute;left:44px;top:52px;bottom:0;width:246px;background:color-mix(in srgb,var(--up-navy-deep) 40%,transparent);padding:10px 10px 0 12px}
.grp{height:28px;font-size:15px;gap:8px;padding-left:4px}.grp span{font:600 12px var(--up-font-body);color:var(--up-soft)}
.r{height:32px;margin:1px 0 2px 10px;padding:0 10px 0 7px;border-radius:var(--up-radius);display:flex;align-items:center;gap:9px;position:relative}.r .n{flex:1;white-space:nowrap}
.r .ic svg{border-radius:3px}.r.off{color:var(--up-soft)}.r.s{background:var(--up-gold);color:var(--up-navy-deep);font-weight:600;margin-right:-22px;padding-right:30px;z-index:2}
.r.hv{background:var(--up-wash);transform:translateX(4px)}.r.rn{background:color-mix(in srgb,var(--up-green) 14%,transparent);box-shadow:inset 0 0 0 1.5px var(--up-green)}.r.rn .sock{background:var(--up-green);padding:4px 5px;border-radius:var(--up-radius-small)}
.tail{position:absolute;left:-14px;top:7px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;width:12px}.tail u{height:3px;background:var(--up-gold);border-radius:0;width:12px}.tail u:nth-child(2){width:8px;background:var(--up-gold)}.tail u:nth-child(3){width:5px}
.sock{display:flex;gap:3px}.sock u{width:5px;height:11px;background:var(--up-navy-deep);border-radius:0}.sock u:nth-child(2){opacity:.7}.sock u:nth-child(3){opacity:.35}
.page{position:absolute;left:290px;right:0;top:52px;bottom:0;overflow:hidden}
.hero{position:absolute;left:0;right:0;top:0;height:280px;overflow:hidden}.hero .art{position:absolute;left:0;right:0;top:0;height:200px}.hero .art svg{width:100%;height:100%}
.head{position:absolute;left:30px;right:28px;top:226px;height:64px;display:flex;align-items:center;gap:14px}.head .t{font-size:34px;line-height:1.05;flex:1}
.gi svg{border-radius:6px;border:0}.gi{padding:3px;background:var(--up-navy);border-radius:6px}
.play{height:44px;width:158px;background:var(--up-red);border:2px solid var(--up-white);border-radius:6px;gap:10px;font-size:18px;position:relative;z-index:2}
.pw{position:relative}.pw .g{position:absolute;right:146px;height:5px;background:var(--up-white);border-radius:0}
.sq{width:40px;height:40px;border:1px solid var(--up-blue-hi);background:var(--up-navy-deep);color:var(--up-white)}
.body{position:absolute;left:30px;right:28px;top:308px;display:flex;gap:24px}.main{flex:1}
.sec{font-size:17px;gap:9px;margin-bottom:10px}.sec svg{margin-top:1px}
.shots{display:flex;gap:10px;margin-bottom:20px}.shots svg{flex:1;height:112px;width:0;border-radius:var(--up-radius-large)}
.main p{line-height:1.55;margin-bottom:9px;max-width:560px}
.meta{width:300px;background:var(--up-navy);border-radius:var(--up-radius-large);padding:14px 18px 12px}
.m{display:flex;font-size:13px;min-height:23px;align-items:baseline}.m>span{width:122px;color:var(--up-soft);flex:none}.m a{color:var(--up-gold);font-weight:600}.m i{font-style:normal;color:var(--up-gold);font-weight:600;font-size:12px;background:var(--up-wash);padding:3px 8px;border-radius:var(--up-radius-small);margin-right:5px;white-space:nowrap}
.m em{font-style:normal;color:var(--up-white);font-weight:600;font-size:13px}
.tick{height:3px;width:34px;background:var(--up-gold);border-radius:0;margin:7px 0 7px}
</style></head><body>
<div class="rail" data-part="sidebar">${ground('left:0;bottom:0;width:44px').replace('<div style="','<div style="display:block;')}<div class="menu" data-part="PART_ElemMainMenu">${ring(24)}</div><div class="on"><span class="pl">${ic('Library',18)}</span></div><div><span class="pl">${ic('Statistics',18)}</span></div></div>
<div class="top" data-part="top-panel"><div class="search c" data-part="PART_TextMainSearch">${ic('Search')}Search</div><div class="tb pl" data-part="PART_ToggleFilter">${ic('Filter')}<span class="dot"></span></div>
<div class="tools" data-part="PART_PanelMainItems"><div class="tb pl">${ic('Sort')}</div><div class="tb pl">${ic('ViewSettings')}</div><div class="tb pl">${ic('Group')}</div><span class="sep" style="align-self:center"></span><div class="tb pl on">${ic('DetailsView')}</div><div class="tb pl">${ic('GridView')}</div><div class="tb pl">${ic('ListView')}</div></div>
<div class="prog c">${ring(16)}<span style="flex:1;white-space:nowrap">Importing library…</span><span style="color:var(--up-soft)">14/24</span>${ic('Clear',12)}<b></b></div>
<div class="tb pl" data-part="PART_ToggleNotifications">${ic('Notifications')}<span class="badge">2</span></div><div class="win"><span class="pl">${ic('WindowMinimize',14)}</span><span class="pl">${ic('WindowMaximize',13)}</span><span class="pl">${ic('WindowClose',14)}</span></div></div>
${skyline('left:44px;bottom:0;width:1236px')}
<div class="list" data-part="game-list"><div class="grp c h">Installed <span>11</span></div>${games.map(row).join('')}</div>
<div class="page" data-part="game-page"><div class="hero"><div class="art">${scene(990,216,6,21,PAL[0],{clouds:5,ground:0})}</div>
${rings('right:28px;bottom:104px')}${ground('left:0;right:0;bottom:64px')}</div>
<div class="head"><span class="gi">${kite('var(--up-red)','var(--up-white)',46,9)}</span><div class="t h">Kestrel Run</div><div class="pw"><span class="g" style="width:46px;top:9px"></span><span class="g" style="width:74px;top:20px"></span><span class="g" style="width:34px;top:31px"></span><div class="play bv pl h">${ring(24,.6)}Play</div></div><div class="sq bv pl">${ic('Options',18)}</div><div class="sq bv pl">${ic('Edit',17)}</div></div>
<div class="body"><div class="main"><div class="sec c h">${ring(12)}Screenshots</div><div class="shots">${sc.map(shot).join('')}</div><div class="sec c h">${ring(12)}Description</div><p>Forty courses built for speed. Pick up momentum on the slopes, keep it through the jumps, and grab every ring on the way down.</p><p>Every course has a safe route and a fast one. The fast one is above you.</p></div>
<div class="meta" data-part="metadata" style="position:relative">${studs}${meta.map(g=>g.map(([a,b,l])=>`<div class="m"><span>${a}</span><div>${l?`<a>${b}</a>`:b}</div></div>`).join('')).join('<div class="tick"></div>')}</div></div></div>
</body></html>`;
fs.writeFileSync(T+'art/preview-details.html',det);
const tree=[['General'],['Appearance'],['General',1],['Advanced',1],['Details View',1,1],['Grid View',1],['List View',1],['Layout',1],['Top panel',1],['Search',0,2],['Updating'],['Metadata'],['Sorting'],['Scripts'],['Import Exclusion List'],['Backup'],['Advanced']];
const cb=(t,on)=>`<div class="c k"><span class="cb ${on?'on':''}">${on?ic('Check',13,3.2):''}</span>${t}</div>`;
const rd=(t,on)=>`<div class="c k"><span class="rd ${on?'on':''}"></span>${t}</div>`;
const set=`<!DOCTYPE html>
<!-- Updraft: Settings window. Blue, gold and pixel rings. -->
<html><head><meta charset="utf-8"><style>${base}
.w{position:absolute;left:180px;top:20px;width:920px;height:680px;background:var(--up-blue);border:2px solid var(--up-navy-deep);border-radius:var(--up-radius-large);overflow:hidden}
.bg svg{width:100%;height:100%}.band{height:44px;background:var(--up-navy-deep);color:var(--up-white);padding:0 0 0 14px;gap:10px;font-size:19px;position:relative;overflow:hidden}.band>.h{position:relative;top:-2px}.band .x{position:absolute;right:8px;width:40px;height:30px;color:var(--up-white)}
.nav{position:absolute;left:0;top:44px;bottom:58px;width:240px;background:var(--up-blue-deep);padding:12px 12px}
.n{height:30px;padding:0 10px;border-radius:var(--up-radius);margin-bottom:1px;position:relative;gap:8px}.n.s{background:var(--up-gold);color:var(--up-navy-deep);font-weight:600}.n.hv{background:var(--up-wash)}
.n .g{position:absolute;right:10px;display:flex;flex-direction:column;gap:3px;align-items:flex-end}.n .g u{height:3px;background:var(--up-red);border-radius:0}
.con{position:absolute;left:240px;right:0;top:44px;bottom:58px;padding:18px 24px}.card{background:var(--up-navy);border-radius:var(--up-radius-large);padding:14px 18px 16px;margin-bottom:14px}.card .h{font-size:17px;margin-bottom:12px}
.k{gap:10px;height:28px}.cb{width:20px;height:20px;border:2px solid var(--up-soft);border-radius:3px;display:flex;align-items:center;justify-content:center;background:var(--up-navy-deep)}.cb.on{background:var(--up-gold);color:var(--up-navy-deep);border-color:var(--up-gold)}
.rd{width:20px;height:20px;border-radius:50%;border:2px solid var(--up-soft);background:var(--up-navy-deep)}.rd.on{border:6px solid var(--up-gold)}
.f{height:32px;border:1px solid var(--up-blue-hi);border-radius:var(--up-radius);background:var(--up-navy-deep);padding:0 12px;position:relative;overflow:hidden}
.fr{height:40px}.fr>span:first-child{width:190px;color:var(--up-soft)}.f.fo{border:2px solid var(--up-gold)}.f.fo:after{content:"";position:absolute;left:0;bottom:0;width:56%;height:3px;background:var(--up-gold)}
.cap{position:absolute;right:0;top:0;bottom:0;width:30px;background:var(--up-wash);color:var(--up-white);border-radius:10px 0 10px 0;display:flex;align-items:center;justify-content:center}
.tr{height:8px;width:260px;background:var(--up-blue-hi);border-radius:4px;position:relative}.tr b{position:absolute;left:0;top:0;bottom:0;width:62%;background:var(--up-gold);border-radius:4px}.tr i{position:absolute;left:calc(62% - 10px);top:-6px;width:20px;height:20px;background:var(--up-red);border:2px solid var(--up-white);border-radius:3px}
.foot{position:absolute;left:0;right:0;bottom:0;height:58px;border-top:1px solid var(--up-hairline);padding:0 20px;gap:10px;color:var(--up-soft)}
.b{height:32px;padding:0 20px;font-weight:600;background:var(--up-navy-deep);color:var(--up-white)}.b.p{background:var(--up-red);color:var(--up-white)}
</style></head><body><div style="position:absolute;inset:0;overflow:hidden" class="bg">${scene(1280,720,10,44,PAL[0],{clouds:7,ground:9})}</div>
<div class="w" data-part="settings-window"><div class="band c">${checker('left:0;right:0;bottom:0;height:8px')}${rings('right:160px;top:7px')}${ring(24)}<span class="h">Settings</span><span class="x pl">${ic('WindowClose',15)}</span></div>
<div class="nav" data-part="settings-nav">${tree.map(([t,l,s])=>`<div class="n c ${s==1?'s bv':s==2?'hv':''}" style="margin-left:${l?18:0}px">${t}${s==1?'<span class="g"><u style="width:18px"></u><u style="width:11px"></u><u style="width:6px"></u></span>':''}</div>`).join('')}</div>
<div class="con" data-part="settings-content"><div class="card" style="position:relative">${studs}<div class="h">Layout</div>${cb('Show game cover image',1)}${cb('Show game icon on the details page',1)}${cb('Use game background image as window background',0)}</div>
<div class="card" style="position:relative">${studs}<div class="h">Game list</div><div class="c" style="gap:34px;margin-bottom:6px">${rd('Icon and name',1)}${rd('Name only',0)}</div><div class="c fr"><span>Item height</span><span class="tr"><b></b><i></i></span><span style="margin-left:14px;font-weight:600">32</span></div><div class="c fr"><span>Missing game icon source</span><span class="f c" style="width:260px">Library icon<span class="cap">${ic('DropDown',14,2.6)}</span></span></div><div class="c fr"><span>Indentation</span><span class="f c fo" style="width:260px">12</span></div></div>
<div class="c" style="gap:10px"><span class="b bv pl">Reset layout</span></div></div>
<div class="foot c" data-part="settings-buttons"><span style="flex:1;font-size:12px">* Requires restart to apply</span><span class="b bv p pl">Save</span><span class="b bv pl">Cancel</span></div></div>
</body></html>`;
fs.writeFileSync(T+'art/preview-settings.html',set);
fs.writeFileSync(T+'art/mark.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" fill-rule="evenodd" d="${rg('A')}"/></svg>\n`);
