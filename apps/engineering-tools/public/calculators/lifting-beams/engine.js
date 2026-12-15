/* SI internally: kN, m, kNm. Source section values from supplied Tedds files.
   Linear elastic analysis only. No AS 4991 certification or stability design. */
(function(root){
const g=9.80665, pos=(x,n)=>x>0?x**n:0;

// InfraBuild/Liberty HRSSP 9th edition (2019), Tables 9 & 10, printed pp 10–11.
// Columns: nominal depth, kg/m, d, bf, tf, tw, Ix(10^6), Zx(10^3),
// Iy(10^6), J(10^3), Iw(10^9), flange fy, web fy, Zex(10^3). 300PLUS only.
const sectionSource='https://www.infrabuild.com/wp-content/uploads/sites/8/2022/02/Hot20Rolled20Cat_Edition9_2019.pdf';
const sections=[[610,125,611.6,229,19.6,11.9,986,3230,39.3,1560,3450,280,300,3680],[610,113,607,228,17.3,11.2,875,2880,34.3,1140,2980,280,300,3290],[610,101,602,228,14.8,10.6,761,2530,29.3,790,2530,300,320,2900],[530,92.4,533,209,15.6,10.2,554,2080,23.8,775,1590,300,320,2370],[530,82,528.2,209,13.2,9.6,477,1810,20.1,526,1330,300,320,2070],[460,82.1,460.4,191,16,9.9,372,1610,18.6,701,919,300,320,1840],[460,74.6,457.4,190,14.5,9.1,335,1460,16.6,530,815,300,320,1660],[460,67.1,453.8,190,12.7,8.5,296,1300,14.5,378,708,300,320,1480],[410,59.7,406.4,178,12.8,7.8,216,1060,12.1,337,467,300,320,1200],[410,53.7,402.6,178,10.9,7.6,188,933,10.3,234,394,320,320,1060],[360,56.7,358.6,172,13,8,161,899,11,338,330,300,320,1010],[360,50.7,355.6,171,11.5,7.3,142,798,9.6,241,284,300,320,897],[360,44.7,352,171,9.7,6.9,121,689,8.1,161,237,320,320,770],[310,46.2,307.2,166,11.8,6.7,100,654,9.01,233,197,300,320,729],[310,40.4,304,165,10.2,6.1,86.4,569,7.65,157,165,320,320,633],[310,32,298,149,8,5.5,63.2,424,4.42,86.5,92.9,320,320,467],[250,37.3,256.2,146,10.9,6.4,55.7,435,5.66,158,85.2,320,320,486],[250,31.4,251.6,146,8.6,6.1,44.5,354,4.47,89.3,65.9,320,320,395],[250,25.7,248,124,8,5,35.4,285,2.55,67.4,36.7,320,320,319],[200,29.8,207,134,9.6,6.3,29.1,281,3.86,105,37.6,320,320,316],[200,25.4,203.2,133,7.8,5.8,23.6,232,3.06,62.7,29.2,320,320,259],[200,22.3,201.6,133,7,5,21,208,2.75,45,26,320,320,227],[200,18.2,198,99,7,4.5,15.8,160,1.14,38.6,10.4,320,320,180],[180,22.2,179,90,10,6,15.3,171,1.22,81.6,8.71,320,320,195],[180,18.1,175,90,8,5,12.1,139,0.975,44.8,6.8,320,320,157],[180,16.1,173,90,7,4.5,10.6,123,0.853,31.5,5.88,320,320,138],[150,18,155,75,9.5,6,9.05,117,0.672,60.5,3.56,320,320,135],[150,14,150,75,7,5,6.66,88.8,0.495,28.1,2.53,320,320,102]].map(([size,mass,d,bf,tf,tw,I,Z,Iy,J,Iw,fy,fyw,Ze])=>({
 id:size+'UB'+mass,name:size+' UB '+mass,mass,d,bf,tf,tw,I:I*1e6,Z:Z*1e3,Iy:Iy*1e6,J:J*1e3,Iw:Iw*1e9,fy,fyw,Ze:Ze*1e3
}));
// AS 4100 cl 6.2 / 6.3: effective-width form factor and member compression capacity.
// Root radii are ignored (Ag slightly low, conservative). alpha_b = 0 for kf = 1 and the
// conservative 0.5 for kf < 1 (hot-rolled UB, Table 6.3.3).

// Hollow section catalogue: supplier mass, approximate sharp-corner geometry.
for(const [d,b,t,m,n] of [[300,200,16,111,1],[350,250,16,136,1],[400,200,16,136,1],[400,300,16,161,1],[300,300,16,136,1],[350,350,16,161,1],[400,400,16,186,1],[300,300,16,136,2],[400,200,16,136,2],[600,300,16,0,1],[600,300,20,0,1]]){
 const A=b*d-(b-2*t)*(d-2*t),I=n*((b*d**3-(b-2*t)*(d-2*t)**3)/12+(n===2?A*d*d/4:0)),Iy=n*(d*b**3-(d-2*t)*(b-2*t)**3)/12,Z=2*I/(n*d);
 sections.push({id:'H'+n+'x'+d+'x'+b+'x'+t,name:(n===2?'2 × ':'')+(m?(d===b?'SHS ':'RHS '):'Fabricated box ')+d+' × '+b+' × '+t,mass:n*(m||A*.00785),d:n*d,bf:b,tf:t,tw:t,I,Iy,Z,Ze:Z,J:n*4*((b-t)*(d-t))**2/(2*(b+d-2*t)/t),Iw:0,fy:350,fyw:350,hollow:true,stack:n,Ag:n*A,As:2*n*t*(d-2*t)});
}
function hollowState(s,p){
 const le=Math.max(2*s.L,s.effectiveLength||0)*1000,Mo=Math.sqrt(Math.PI**2*s.E*p.Iy/le**2*s.G*p.J)/1e6,Ms=p.fy*p.Z/1e6,red=Math.min(1,1.8/(Math.sqrt((Ms/Mo)**2+3)+Ms/Mo));
 const NeX=Math.PI**2*s.E*p.I/le**2/1000,NeY=Math.PI**2*s.E*p.Iy/le**2/1000,Ny=p.fy*p.Ag/1000;
 const compression={Ag:p.Ag,Ae:p.Ag,kf:1,Ns:Ny,phiNs:.9*Ny,phiNcx:.9/(1/NeX+1/Ny),phiNcy:.9/(1/NeY+1/Ny)};
 return {...s,capBasis:'ltb',catalogueId:p.id,section:p.name,mass:p.mass,depth:p.d,I:p.I,Z:p.Z,As:p.As,Mcap:.9*Ms*red,Vcap:.9*.6*p.fy*p.As/1000,sectionM:.9*Ms,Mo,reduction:red,frames:null,compression,hollowLe:le/1000,sectionData:p};
}

function compressionSection(p){
 const bf=(p.bf-p.tw)/2,bw=p.d-2*p.tf;
 const lf=bf/p.tf*Math.sqrt(p.fy/250),lw=bw/p.tw*Math.sqrt(p.fyw/250);
 const bef=Math.min(bf,bf*16/lf),bew=Math.min(bw,bw*45/lw);
 const Ag=2*p.bf*p.tf+bw*p.tw,Ae=2*(2*bef+p.tw)*p.tf+bew*p.tw;
 // Squash load on the lower of the flange/web yield stresses (single fy, as the ASI capacity tables).
 const Ns=Ae*Math.min(p.fy,p.fyw)/1000;
 return {Ag,Ae,kf:Ae/Ag,Ns,phiNs:0.9*Ns};
}
function columnFactor(leMm,r,kf,fy){
 const ln=(leMm/r)*Math.sqrt(kf)*Math.sqrt(fy/250),ab=kf<1?0.5:0;
 const aa=2100*(ln-13.5)/(ln*ln-15.3*ln+2050),lam=ln+aa*ab;
 if(lam<=0)return 1;
 const eta=Math.max(0,0.00326*(lam-13.5)),k=(lam/90)**2,xi=(k+1+eta)/(2*k);
 return Math.min(1,xi*(1-Math.sqrt(Math.max(0,1-(90/(xi*lam))**2))));
}
// Boxed UB: side plates fitted between the flanges at the flange tips, welded on all four seams.
// Closed-section torsion constant J = 4Am^2 / sum(s/t) (Bredt), warping constant taken as zero
// (conservative). Plate fy from AS/NZS 3678 by thickness; the lower of UB and plate fy is used.
function plateFy(grade,t){return grade==='250'?(t<=8?280:t<=12?260:t<=50?250:240):(t<=12?360:t<=20?350:340);}
function boxedSection(p,s){
 const t=Number(s.boxT),h=p.d-2*p.tf,b=p.bf-t,H=p.d-p.tf,fyp=plateFy(s.boxGrade,t);
 const I=p.I+2*t*h**3/12,Iy=p.Iy+2*(h*t**3/12+h*t*(p.bf/2-t/2)**2),J=4*(b*H)**2/(2*b/p.tf+2*H/t),Z=I/(p.d/2);
 const fy=Math.min(p.fy,fyp),rt=Math.sqrt(fy/250);
 // AS 4100 Table 5.2: side plates and web as webs (82/115), flange between plates both edges supported (30/45).
 const els=[[h/t*rt,82,115],[(p.bf-2*t)/p.tf*rt,30,45],[h/p.tw*Math.sqrt(p.fyw/250),82,115]];
 const [ls,lp,ly]=els.reduce((a,e)=>e[0]/e[2]>a[0]/a[2]?e:a),Zc=Math.min(p.Ze+2*t*h*h/4,1.5*Z);
 const Ze=ls<=lp?Zc:ls<=ly?Z+(ly-ls)/(ly-lp)*(Zc-Z):Z*ly/ls;
 return {...p,mass:p.mass+2*t*h*0.00785,I,Iy,J,Iw:0,Z,Ze,fy,fyp,plateA:2*t*h,boxT:t,slender:ls>ly};
}
function sectionState(s,id){
 const p0=sections.find(p=>p.id===id);if(!p0)throw new Error('Unknown UB section.');
 if(p0.hollow)return hollowState(s,p0);
 const boxed=s.capBasis==='boxed'&&Number(s.boxT)>0,p=boxed?boxedSection(p0,s):p0;
 const sectionM=0.9*p.fy*p.Ze/1e6;
 const Vcap=0.9*0.6*p.fyw*(p.d-2*p.tf)*p.tw/1000+(boxed?0.9*0.6*p.fyp*p.plateA/1000:0);
 const Mof=le=>Math.sqrt((Math.PI**2*s.E*p.Iy/le**2)*(s.G*p.J+Math.PI**2*s.E*p.Iw/le**2))/1e6;
 // Stable equivalent of 0.6 * (sqrt(ratio^2 + 3) - ratio); alpha_m = 1.
 const red=M0=>{const ratio=(sectionM/0.9)/M0;return Math.min(1,1.8/(Math.sqrt(ratio*ratio+3)+ratio));};
 let Mcap=sectionM,Mo=null,reduction=1,frames=null,leMinor=null;
 if(s.capBasis==='ltb'||boxed){
  const le=s.effectiveLength*1000;Mo=Mof(le);reduction=red(Mo);Mcap=sectionM*reduction;leMinor=le;
 }else if(s.capBasis==='frames'){
  // Cross-frames between the two beams: each bay between frames is a segment with twist prevented at
  // both ends (kt = 1), load height kl and kr as selected. Global buckling of the twin-beam system:
  // Yura, Helwig, Herman & Zhou (2008), Mgs = pi^2 s E sqrt(Ix Iy) / L^2 for the pair, with L taken
  // as kl x lug spacing to allow for load height (engineering judgement, not a code clause).
  const f=leFactors(s),n=Math.max(1,Math.ceil(s.L/s.frameSpacing-1e-9)),seg=s.L/n,le=f.kl*f.kr*seg*1000;
  const MoSeg=Mof(le),Mgs=Math.PI**2*s.beamSep*1000*s.E*Math.sqrt(p.I*p.Iy)/(f.kl*s.L*1000)**2/2/1e6;
  const rs=red(MoSeg),rg=red(Mgs);reduction=Math.min(rs,rg);Mo=rs<=rg?MoSeg:Mgs;Mcap=sectionM*reduction;leMinor=seg*1000;
  frames={n,seg,le:le/1000,MoSeg,Mgs,governs:rs<=rg?'bay':'system'};
 }
 const c=compressionSection(p0);let comp=c,fyc=Math.max(p0.fy,p0.fyw);
 if(boxed){const h=p.d-2*p.tf,lam=h/p.boxT*Math.sqrt(p.fyp/250),be=Math.min(h,h*35/lam),Ag=c.Ag+p.plateA,Ae=c.Ae+2*be*p.boxT,Ns=Ae*Math.min(p.fy,p.fyw)/1000;comp={Ag,Ae,kf:Ae/Ag,Ns,phiNs:0.9*Ns};fyc=Math.max(p.fy,p.fyw);}
 const ax=columnFactor(s.L*1000,Math.sqrt(p.I/comp.Ag),comp.kf,fyc);
 // Minor axis: the clamped deck restrains the top flange in the 'section' basis; otherwise Le, or the frame bay.
 const ay=leMinor===null?null:columnFactor(leMinor,Math.sqrt(p.Iy/comp.Ag),comp.kf,fyc);
 const compression={...comp,phiNcx:ax*comp.phiNs,phiNcy:ay===null?null:ay*comp.phiNs};
 return {...s,catalogueId:id,section:boxed?p0.name+' boxed, '+p.boxT+' mm plates':p0.name,mass:p.mass,depth:p.d,I:p.I,Z:p.Z,As:p.d*p.tw+(boxed?p.plateA:0),compression,
  Mcap:s.capBasis==='verified'?s.Mcap:Mcap,Vcap:s.capBasis==='verified'?s.Vcap:Vcap,
  sectionM,Mo,reduction,frames,hollowLe:null,sectionData:p};
}
function resolveState(s){return s.catalogueId&&s.catalogueId!=='custom'?sectionState(s,s.catalogueId):s;}
function comparison(s){
 const r=calculate(s);if(r.errors.length)return {errors:r.errors};
 const c=ceiling(s),wllFactor=s.wllFactor??1.5,wll=c?c.mass/wllFactor:null;
 return {errors:[],wllFactor,wll,wllRemaining:wll===null?null:wll-r.payload,wllUtilisation:wll===null?null:wll>0?r.payload/wll:r.payload>0?Infinity:0,wllStatus:wll===null?'unavailable':r.payload>wll+1e-9?'exceeded':'within',payload:r.payload,ceiling:c?.mass??null,remaining:c?c.mass-r.payload:null,
  governing:c?.governing??r.governing,trialGoverning:r.governing,ceilingGoverning:c?.governing??null,shearCapacityExhausted:r.shearCapacityExhausted,ratio:r.ratio,
  status:r.ratio>1?'exceeded':'within',
  scope:s.capBasis==='verified'?'Entered member capacities':s.capBasis==='section'?'Top flange continuously restrained (user confirmed)':s.capBasis==='boxed'?'Boxed UB, buckling screening':s.capBasis==='frames'?'Cross-frames between beams, buckling screening':'Preliminary member screening'};
}

// Use the same catalogue state and checks as selecting the hollow section in the main analysis.
function hollowComparison(s){
 return sections.filter(p=>p.hollow).map(p=>{
  const trial=sectionState(s,p.id);
  return {section:p,trial,...comparison(trial)};
 });
}

function suggestSection(s){
 const errors=validate(s);if(errors.length)return {reason:errors[0]};
 if(s.n!==2)return {reason:'Single-beam mode is analysis only; review the lifting arrangement.'};
 const current=sections.find(p=>p.id===s.catalogueId);
 if(!current||s.capBasis==='verified')return {reason:'Select a catalogue UB with an automatic capacity basis to compare larger sizes. Verified capacities cannot be transferred to another UB.'};
 if(s.loads.reduce((sum,l)=>sum+l.mass,0)<=0)return {reason:'Enter a non-zero payload before sizing.'};
 const candidates=sections.filter(p=>!!p.hollow===!!current.hollow&&p.mass>current.mass&&p.d>=current.d).sort((a,b)=>a.mass-b.mass);
 for(const section of candidates){
  const next=sectionState(s,section.id),r=calculate(next,s.wllFactor??1.5);
  if(!r.errors.length&&r.ratio<=1){return {section:section.name,...comparison(next)};}
 }
 return {reason:'No larger '+(current.hollow?'hollow section':'UB')+' in this catalogue meets the calculated WLL screening for these inputs. Review the lifting arrangement or obtain a separately designed lifting system.'};
}
const defaults=()=>({catalogueId:'460UB67.1',effectiveLength:11.06,effectiveLengthManual:false,leEnds:'FF',klPos:'top',kr:1,Ncap:0,depth:453.8,lugHeight:90,wllFactor:1.5,restraintConfirmed:false,restraintDetail:'',boxT:10,boxGrade:'350',frameSpacing:2.5,beamSep:4,project:'Bridge deck lift',number:'',designer:'Maria',section:'460 UB 67.1',L:7.9,o:0.3,mass:67.1,E:200000,G:80000,I:295800000,As:3859,Z:1303000,Mcap:399.33,Vcap:625.16,capBasis:'ltb',share:50,n:2,dynamic:1,gG:1.2,gQ:1.5,defRatio:250,stiffness:1,angle:0,loads:[{type:'udl',mass:27.3,width:7.5,center:3.95}]});
function validate(s){
 let e=[];
 if(!Number.isFinite(s.wllFactor??1.5)||(s.wllFactor??1.5)<1)e.push('WLL calculation factor must be at least 1.0.');
 if(!['section','ltb','verified','boxed','frames'].includes(s.capBasis))e.push('Select a valid capacity basis.');
 if(['boxed','frames'].includes(s.capBasis)&&(!s.catalogueId||s.catalogueId==='custom'))e.push('Boxed and cross-frame bases need a catalogue UB.');
 if(s.capBasis==='boxed'&&(!Number.isFinite(s.effectiveLength)||s.effectiveLength<=0))e.push('Effective buckling length must be greater than zero.');
 if(s.capBasis==='boxed'&&!(Number(s.boxT)>0&&Number(s.boxT)<=40))e.push('Box side plate thickness must be between 0 and 40 mm.');
 if(s.capBasis==='frames'&&s.n!==2)e.push('Cross-frames need two beams.');
 if(s.capBasis==='frames'&&!(s.frameSpacing>0))e.push('Cross-frame spacing must be greater than zero.');
 if(!(Number(s.beamSep??4)>0))e.push('Beam separation must be greater than zero.');
 if(s.catalogueId&&s.catalogueId!=='custom'&&!sections.some(p=>p.id===s.catalogueId))e.push('Unknown UB section.');
 if(s.capBasis==='ltb'&&(!Number.isFinite(s.effectiveLength)||s.effectiveLength<=0))e.push('Effective buckling length must be greater than zero.');
 if(s.capBasis==='ltb'&&(!s.catalogueId||s.catalogueId==='custom'))e.push('Automatic buckling screening requires a catalogue UB.');
 // Continuous top flange restraint removes the buckling check entirely, so it must be positively confirmed. The detail note is optional.
 if(s.capBasis==='section'&&s.restraintConfirmed!==true)e.push('Top flange restraint: tick the confirmation that the deck is clamped to the top flange.');const positive=['L','mass','E','G','I','As','Z','Mcap','Vcap','dynamic','gG','gQ','defRatio','stiffness'];
 for(const k of positive)if(!Number.isFinite(s[k])||s[k]<=0)e.push(k+' must be greater than zero.');
 if(!Number.isFinite(s.o)||s.o<0)e.push('End overhang must be zero or positive.');
 if(!Number.isFinite(s.lugHeight)||s.lugHeight<0)e.push('Lug pin height above the top flange must be zero or positive.');
 if(Number.isFinite(s.angle)&&s.angle>0&&!(Number.isFinite(s.depth)&&s.depth>0))e.push('Section depth must be greater than zero for the lug eccentricity check.');
 if(Number.isFinite(s.angle)&&s.angle>0&&(s.capBasis==='verified'||!s.catalogueId||s.catalogueId==='custom')&&!(Number.isFinite(s.Ncap)&&s.Ncap>0))e.push('Inclined slings put the beam in compression: enter the design compression capacity φNc per beam.');
 if(![1,2].includes(s.n))e.push('Select one or two beams.');
 if(!Number.isFinite(s.share)||s.share<=0||s.share>=100)e.push('Beam 1 share must be between 0 and 100%.');
 if(!Number.isFinite(s.angle)||s.angle<0||s.angle>=80)e.push('Sling angle must be from 0 to less than 80° from vertical.');
 if(!s.loads?.length)e.push('Add at least one payload.');
 (s.loads||[]).forEach((l,i)=>{if(!['udl','point'].includes(l.type))e.push('Unknown load type.');if(!Number.isFinite(l.mass)||l.mass<0)e.push('Load '+(i+1)+': mass cannot be negative.');if(!Number.isFinite(l.center)||l.center<0||l.center>s.L)e.push('Load '+(i+1)+': centre must lie between the lugs.');if(l.type==='udl'&&(!Number.isFinite(l.width)||l.width<=0||l.center-l.width/2< -1e-9||l.center+l.width/2>s.L+1e-9))e.push('Load '+(i+1)+': distributed load must fit between the lugs.');});
 return e;
}
function response(s,share,scale=1,strength=true){
 // The hoisting dynamic factor acts on everything suspended from the hook, including the beam.
 const L=s.L,o=s.o, sw=s.mass*g/1000*(strength?s.gG:1)*s.dynamic,qf=(strength?s.gQ:1)*s.dynamic;
 const udls=[{a:-o,b:L+o,q:sw}],points=[];
 for(const l of s.loads){let P=l.mass*g*share*scale*qf;if(l.type==='point')points.push({x:l.center,P});else udls.push({a:l.center-l.width/2,b:l.center+l.width/2,q:P/l.width});}
 let total=0,mom=0;udls.forEach(l=>{let w=l.q*(l.b-l.a);total+=w;mom+=w*(l.a+l.b)/2;});points.forEach(l=>{total+=l.P;mom+=l.P*l.x;});
 const RB=mom/L,RA=total-RB;
 // Inclined slings: the inward sling force acts at the lug pin, e above the centroid, giving a
 // uniform sagging moment N* x e between the lugs (no shear). Zero for vertical slings.
 const N=s.angle>0?Math.max(RA,RB)*Math.tan(s.angle*Math.PI/180):0,e=N>0?(s.depth/2+s.lugHeight)/1000:0,Me=N*e;
 function V(x){return RA*(x>=0?1:0)+RB*(x>=L?1:0)-udls.reduce((v,l)=>v+l.q*(pos(x-l.a,1)-pos(x-l.b,1)),0)-points.reduce((v,l)=>v+l.P*(x>=l.x?1:0),0);}
 function M0(x){return RA*pos(x,1)+RB*pos(x-L,1)-udls.reduce((v,l)=>v+l.q*(pos(x-l.a,2)-pos(x-l.b,2))/2,0)-points.reduce((v,l)=>v+l.P*pos(x-l.x,1),0);}
 function M(x){return M0(x)+(x>=0&&x<=L?Me:0);}
 function F(x){return RA*pos(x,3)/6+RB*pos(x-L,3)/6-udls.reduce((v,l)=>v+l.q*(pos(x-l.a,4)-pos(x-l.b,4))/24,0)-points.reduce((v,l)=>v+l.P*pos(x-l.x,3)/6,0)+Me*(pos(x,2)-pos(x-L,2))/2;}
 const EI=s.E*1000*s.I*1e-12*s.stiffness,GA=s.G*1000*s.As*1e-6,fl=(F(L)-F(0))/L,ml=(M0(L)-M0(0))/L;
 // Shear deformation follows V only, so it uses the moment without the uniform eccentricity part.
 function d(x){return (-(F(x)-F(0)-fl*x)/EI+(M0(x)-M0(0)-ml*x)/GA)*1000;}
 const breaks=[-o,0,L,L+o,...points.map(p=>p.x),...udls.flatMap(l=>[l.a,l.b])].filter(x=>x>=-o&&x<=L+o).sort((a,b)=>a-b).filter((x,i,a)=>i===0||Math.abs(x-a[i-1])>1e-9);
 let critical=[...breaks];
 for(let i=0;i<breaks.length-1;i++){let a=breaks[i],b=breaks[i+1],eps=Math.min(1e-7,(b-a)/100),v1=V(a+eps),v2=V(b-eps);if(v1*v2<0)critical.push(a+eps+(b-a-2*eps)*v1/(v1-v2));}
 let maxM=0,xM=0,maxV=0,maxD=0,xD=0;
 for(const x of critical){let m=Math.abs(M(x));if(m>maxM){maxM=m;xM=x;}for(const xx of [x-1e-8,x+1e-8]){if(xx>=-o&&xx<=L+o)maxV=Math.max(maxV,Math.abs(V(xx)));}}
 const samples=[];for(let i=0;i<=500;i++){let x=-o+(L+2*o)*i/500;let dd=d(x);if(Math.abs(dd)>maxD){maxD=Math.abs(dd);xD=x;}samples.push({x,M:M(x),V:V(x),d:dd});}
 return {RA,RB,maxM,xM,maxV,maxD,xD,samples,total,V,M,critical,N,e,Me};
}
function calculate(s,scale=1){
 let errors=validate(s);if(errors.length)return {errors};
 s=resolveState(s);errors=validate(s);if(errors.length)return {errors};
 const shares=s.n===1?[1]:[s.share/100,1-s.share/100];
 const phiMs=s.sectionM??s.Mcap,userN=s.capBasis==='verified'||!s.compression;
 const beams=shares.map((share,i)=>{let u=response(s,share,scale,true),v=response(s,share,scale,false),r=s.angle*Math.PI/180;
  // AS 4100 cl 5.12.3: shear capacity reduced where M* > 0.75 phiMs, checked along the beam.
  let uv=0,shearCapacityExhausted=false,shearInteraction=false;const xs=[...u.critical.flatMap(x=>[x-1e-8,x+1e-8]),...u.samples.map(p=>p.x)].filter(x=>x>=-s.o&&x<=s.L+s.o);
  for(const x of xs){
   const m=Math.abs(u.M(x)),f=m<=0.75*phiMs?1:Math.max(0,2.2-1.6*m/phiMs),vv=Math.abs(u.V(x));
   // A positive shear demand with zero reduced capacity has no finite utilisation.
   // Keep it as a hard failure in the numerical solver; never display a made-up percentage.
   const exhausted=f===0&&vv>0,ratio=f>0?vv/(s.Vcap*f):exhausted?Infinity:0;
   if(exhausted)shearCapacityExhausted=true;
   if(ratio>uv){uv=ratio;shearInteraction=f<1;}
  }
  // Inclined slings: uniform compression between the lugs, AS 4100 Section 8 linear interaction
  // (section 8.3, in-plane 8.4.2.2 and out-of-plane 8.4.4.1 simplified forms).
  const N=u.N;let uc=0,combined=null;
  if(N>0){
   if(userN){uc=N/s.Ncap+u.maxM/s.Mcap;combined={N,basis:'user',phiNc:s.Ncap};}
   else{const c=s.compression,parts=[N/c.phiNs+u.maxM/phiMs,N/c.phiNcx+u.maxM/phiMs];if(c.phiNcy!==null)parts.push(N/c.phiNcy+u.maxM/s.Mcap);uc=Math.max(...parts);combined={N,basis:'catalogue',phiNs:c.phiNs,phiNcx:c.phiNcx,phiNcy:c.phiNcy};}
  }
  return {name:'Beam '+(i+1),share,u,v,um:u.maxM/s.Mcap,uv,shearCapacityExhausted,shearInteraction,ud:v.maxD/(s.L*1000/s.defRatio),uc,combined,Me:u.Me,e:u.e,sling:Math.max(u.RA,u.RB)/Math.cos(r),slingService:Math.max(v.RA,v.RB)/Math.cos(r),H:N,stress:u.maxM*1e6/s.Z};});
 let ratios=[Math.max(...beams.map(b=>b.um)),Math.max(...beams.map(b=>b.uv)),Math.max(...beams.map(b=>b.ud)),Math.max(...beams.map(b=>b.uc))];
 let index=ratios.indexOf(Math.max(...ratios));
 const shearCapacityExhausted=beams.some(b=>b.shearCapacityExhausted);
 const shearGoverning=shearCapacityExhausted?'Bending–shear interaction (zero reduced shear capacity)':beams.some(b=>b.uv===ratios[1]&&b.shearInteraction)?'Bending–shear interaction':'Shear';
 return {errors:[],warnings:warnings(s),beams,ratios,shearCapacityExhausted,governing:['Bending',shearGoverning,'Deflection','Combined compression and bending'][index],ratio:ratios[index],payload:s.loads.reduce((v,l)=>v+l.mass,0)*scale,tare:s.mass*(s.L+2*s.o)*s.n/1000};
}
// AS 4100 cl 5.6.3: Le = kt kl kr l. kt from Table 5.6.3(1) (nw = 1), kl Table 5.6.3(2), kr Table 5.6.3(3).
function leFactors(s){
 const p=sections.find(q=>q.id===s.catalogueId),l=s.L*1000;
 let kt=1;
 if(p&&l>0&&s.leEnds!=='FF'){const x=((p.d-2*p.tf)/l)*(p.tf/(2*p.tw))**3;kt=1+(s.leEnds==='PP'?2:1)*x;}
 const kl=s.klPos==='top'?1.4:1.0,kr=[1,0.85,0.7].includes(Number(s.kr))?Number(s.kr):1;
 return {kt,kl,kr,l:s.L,le:kt*kl*kr*s.L};
}
function warnings(s){
 const w=[];
 if(sections.find(p=>p.id===s.catalogueId)?.hollow)w.push('HOLLOW SECTION TRIAL ONLY: approximate sharp-corner properties, assumed 350 MPa, effective length at least twice lug spacing, simplified compression and gross shear; local buckling, composite seams, connections, fatigue and free-twist stability not verified. Not a certified WLL.');
 if(s.capBasis==='ltb'){
 const f=leFactors(s);
  if(s.effectiveLength<f.le-1e-3){
   if(s.effectiveLength<s.L-1e-9)w.push('Effective length Lₑ = '+s.effectiveLength+' m is shorter than the lug spacing ('+s.L+' m) and shorter than kt × kl × kr × l = '+f.le.toFixed(2)+' m. That needs proven intermediate restraints to the compression (top) flange. If the deck is clamped to the top flange, use the restrained basis instead.');
   else w.push('Lₑ = '+s.effectiveLength+' m is less than kt × kl × kr × l = '+f.le.toFixed(2)+' m for the selected factors'+(s.klPos==='top'?' (deck on the top flange, so AS 4100 Table 5.6.3 load height factor kl = 1.4 applies)':'')+'. Justify the entered value or reset it to the calculated one.');
  }
  if(f.kr<1)w.push('kr = '+f.kr+' assumes the lug detail stops the flanges rotating in plan. Ordinary lugs do not; confirm the detail or use kr = 1.0.');
  if(s.klPos!=='top')w.push('Load height factor kl = 1.0 assumes the deck load is applied at or below the shear centre (hung from or bearing on the bottom flange). If the deck rests on the top flange, kl = 1.4.');
 }
 if(['boxed','frames'].includes(s.capBasis)&&s.leEnds==='FF')w.push('Twist restraint at the lugs: a beam hung from top flange lugs alone is free to twist there. kt = 1.0 needs end struts or frames tying the two beams together at the lugs.');
 if(s.dynamic<1.05&&s.gQ>1)w.push('Dynamic factor is 1.0: no allowance for hoisting dynamics. Use a value for the crane and hoisting class (AS 1418.1), or justify 1.0.');
 if(s.angle>0)w.push('Inclined slings: lug eccentricity is included with the lug pin '+s.lugHeight+' mm above the top flange ('+(s.depth/2+s.lugHeight).toFixed(0)+' mm above the beam centroid). Check this matches the lugs and that the slings run in the plane of the beam.');
 return w;
}
function ceiling(s){
 const zero=calculate(s,0);if(zero.errors.length)return null;
 const base=s.loads.reduce((v,l)=>v+l.mass,0);if(base<=0)return null;
 if(zero.ratio>=1)return {mass:0,governing:zero.governing};
 let low=0,high=1;while(calculate(s,high).ratio<1&&high<1e6)high*=2;
 for(let i=0;i<35;i++){let mid=(low+high)/2;if(calculate(s,mid).ratio<=1)low=mid;else high=mid;}
 const r=calculate(s,low);return {mass:base*low,governing:r.governing};
}
function envelope(s,widths){return widths.map(width=>{let state={...s,loads:[{type:'udl',mass:1,width,center:s.L/2}]};let c=ceiling(state);return {width,...c};});}
const api={plateFy,boxedSection,leFactors,compressionSection,columnFactor,warnings,sections,sectionSource,sectionState,resolveState,comparison,hollowComparison,suggestSection,g,defaults,validate,response,calculate,ceiling,envelope};if(typeof module!=='undefined')module.exports=api;else root.BeamEngine=api;
})(typeof window!=='undefined'?window:globalThis);
