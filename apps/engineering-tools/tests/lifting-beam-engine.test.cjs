const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const context={module:{exports:{}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/calculators/lifting-beams/engine.js'),'utf8'),context);
const B=context.module.exports;
const assert=require('node:assert/strict');
const s=B.defaults();
function near(x,y,tol=1e-6){assert.ok(Math.abs(x-y)<=tol,`${x} differs from ${y}`);}
const clamped={restraintConfirmed:true,restraintDetail:'Deck clamped to top flange (test)'};
let p={...s,...clamped,catalogueId:'custom',capBasis:'section',n:1,o:0,mass:1e-9,gG:1,gQ:1,loads:[{type:'point',mass:10/B.g,width:0,center:s.L/2}]};
let r=B.calculate(p).beams[0];near(r.u.RA,5);near(r.u.maxM,10*s.L/4);
const EI=s.E*1000*s.I*1e-12,GA=s.G*1000*s.As*1e-6;
near(r.v.maxD,1000*(10*s.L**3/(48*EI)+10*s.L/(4*GA)),1e-5);
let u={...p,loads:[{type:'udl',mass:10/B.g,width:s.L,center:s.L/2}]};
r=B.calculate(u).beams[0];near(r.u.maxM,10*s.L/8);near(r.v.maxD,1000*(5*10*s.L**3/(384*EI)+10*s.L/(8*GA)),1e-5);
let ecc={...p,loads:[{type:'point',mass:10/B.g,width:0,center:2}]};
r=B.calculate(ecc).beams[0];near(r.u.RB,10*2/s.L);near(r.u.maxM,10*2*(s.L-2)/s.L);
let sw={...s,loads:[{type:'point',mass:0,width:0,center:0}],gG:1,gQ:1};
r=B.calculate(sw).beams[0];const q=s.mass*B.g/1000;
near(r.u.RA,q*(s.L+2*s.o)/2);near(r.u.maxM,q*s.L*s.L/8-q*s.o*s.o/2,1e-5);
let unequal=B.calculate({...s,share:65});near(unequal.beams[0].share,.65);assert.ok(unequal.beams[0].u.maxM>unequal.beams[1].u.maxM);
let cap=B.ceiling(s);near(B.calculate(s,cap.mass/27.3).ratio,1,1e-6);
let widths=B.envelope(s,[4.5,5,7.5]);assert.ok(widths[0].mass<widths[1].mass&&widths[1].mass<widths[2].mass);
assert.ok(B.validate({...s,loads:[{type:'udl',mass:1,width:10,center:3.95}]}).length);
assert.ok(B.validate({...s,angle:90}).length);
let actual={...s,gG:1,gQ:1,loads:[{type:'udl',mass:196/B.g,width:5,center:3.95},{type:'udl',mass:98/B.g,width:2.5,center:3.95},{type:'udl',mass:59/B.g,width:1,center:3.95}]};
let a=B.calculate(actual).beams[0];near(a.v.maxD,28.8,.1);near(a.u.maxM*2,547,.2);
let angle=B.calculate({...s,angle:30}).beams[0];near(angle.sling,angle.u.RA/Math.cos(Math.PI/6));near(angle.H,angle.u.RA*Math.tan(Math.PI/6));
console.log('Analytical beam, deflection, sharing, sling-force, ceiling and input-validation checks passed. Saved Tedds test-pattern deflection reproduced within 0.1 mm.');

for(const section of B.sections){
 const state=B.sectionState(B.defaults(),section.id);
 assert.equal(state.mass,section.mass);
 assert.ok(state.Mcap>0 && state.Mcap<=state.sectionM);
 const limit=B.ceiling(state);
 near(B.calculate(state,limit.mass/state.loads[0].mass).ratio,1,1e-6);
 assert.ok(B.sectionState({...state,effectiveLength:section.hollow?100:15},section.id).Mcap<B.sectionState({...state,effectiveLength:3},section.id).Mcap);
 assert.ok(B.ceiling({...state,share:70}).mass<B.ceiling({...state,share:50}).mass);
}
const chosen=B.sectionState(B.defaults(),'410UB59.7');
near(chosen.I,216e6);near(chosen.Z,1060e3);near(chosen.mass,59.7);
near(B.sectionState({...B.defaults(),capBasis:'section'},'460UB67.1').Mcap,399.6);
const independent={...B.defaults(),capBasis:'verified',Mcap:123,Vcap:456};
near(B.resolveState(independent).Mcap,123);near(B.resolveState(independent).Vcap,456);
assert.ok(B.validate({...s,effectiveLength:0}).length);
assert.ok(B.validate({...s,catalogueId:'unknown'}).length);
assert.ok(B.validate({...s,catalogueId:'custom',capBasis:'ltb'}).length);
assert.equal(B.comparison(s).status,'exceeded');
assert.ok(B.comparison(s).remaining<0);
assert.equal(B.comparison({...s,loads:[{type:'point',mass:0,width:0,center:3.95}]}).ceiling,null);
console.log('UB catalogue, buckling screening, sharing sensitivity, capacity limits and deck comparisons passed.');

const screenshot={...B.defaults(),...clamped,capBasis:'section',loads:[{type:'udl',mass:38.16,width:5.3,center:4.25}]};
const factored=B.comparison(screenshot);
near(factored.ceiling,40.99708179,1e-6);
near(factored.wll,factored.ceiling/1.5);
assert.equal(factored.status,'within');
assert.equal(factored.wllStatus,'exceeded');
near(B.comparison({...screenshot,wllFactor:1}).wll,factored.ceiling);
near(B.comparison({...screenshot,wllFactor:2}).wll,factored.ceiling/2);
near(B.calculate({...screenshot,wllFactor:2}).beams[0].u.maxM,B.calculate(screenshot).beams[0].u.maxM);
const legacy={...screenshot};delete legacy.wllFactor;
near(B.comparison(legacy).wll,factored.wll);
for(const wllFactor of [0,-1,0.9,NaN,Infinity])assert.ok(B.validate({...screenshot,wllFactor}).length);
const candidate=B.suggestSection(screenshot);
assert.ok(candidate.section);
assert.equal(candidate.wllStatus,'within');
assert.ok(candidate.wll>=38.16);
assert.ok(B.suggestSection({...screenshot,loads:[{type:'point',mass:10000,width:0,center:3.95}]}).reason);
assert.ok(B.suggestSection({...screenshot,capBasis:'verified'}).reason);
assert.ok(B.suggestSection({...screenshot,catalogueId:'custom'}).reason);
assert.ok(B.suggestSection({...screenshot,n:1}).reason);
assert.equal(B.comparison({...screenshot,loads:[{type:'point',mass:0,width:0,center:3.95}]}).wllStatus,'unavailable');
console.log('Additional WLL factor, unchanged load effects, legacy cases and larger UB sizing checks passed.');

// Top flange continuously restrained (deck clamped) must be confirmed and described before it calculates.
const restrained={...B.defaults(),capBasis:'section',o:0,gG:1,gQ:1,loads:[{type:'udl',mass:196/B.g,width:5,center:3.95},{type:'udl',mass:98/B.g,width:2.5,center:3.95},{type:'udl',mass:59/B.g,width:1,center:3.95}]};
assert.ok(B.calculate(restrained).errors.some(e=>e.startsWith('Top flange restraint')));
assert.equal(B.calculate({...restrained,restraintConfirmed:true,restraintDetail:''}).errors.length,0);
assert.ok(B.calculate({...restrained,restraintConfirmed:false,restraintDetail:'Clamps at 600'}).errors.length);
const tedds=B.calculate({...restrained,...clamped});
assert.equal(tedds.errors.length,0);
// Supplied Tedds "Actual Loading" (2 x 460UB67.1, top flange fully restrained, 1.0 factors): M* 547 kNm, V* 181.7 kN, M ratio 0.685, deflection 28.8 mm.
near(tedds.beams[0].u.maxM*2,547,0.5);near(tedds.beams[0].u.maxV*2,181.7,0.2);near(tedds.ratios[0],0.685,0.003);near(tedds.beams[0].v.maxD,28.8,0.1);
// Restrained basis ignores effective length and is never below the buckling screen.
near(B.resolveState({...restrained,...clamped,effectiveLength:20}).Mcap,B.resolveState({...restrained,...clamped,effectiveLength:2}).Mcap);
assert.ok(B.resolveState({...restrained,...clamped}).Mcap>=B.resolveState({...restrained,capBasis:'ltb'}).Mcap);
assert.equal(B.comparison({...restrained,...clamped}).scope,'Top flange continuously restrained (user confirmed)');
console.log('Top flange restrained basis: confirmation required and supplied Tedds actual-loading results reproduced.');

// Dynamic factor acts on the beam self-weight as well as the payload.
{const empty={...B.defaults(),loads:[{type:'point',mass:0,width:0,center:3.95}]};
 near(B.calculate({...empty,dynamic:1.3}).beams[0].u.maxM,1.3*B.calculate({...empty,dynamic:1}).beams[0].u.maxM,1e-9);
 near(B.calculate({...empty,dynamic:1.3}).beams[0].v.maxD,1.3*B.calculate({...empty,dynamic:1}).beams[0].v.maxD,1e-9);}

// AS 4100 cl 5.12.3 bending-shear interaction reproduces the supplied Tedds point-load runs.
{const tb={...B.defaults(),catalogueId:'custom',capBasis:'verified',Mcap:798.7/2,Vcap:1250.3/2,o:0,mass:67.5,I:295.8e6,As:3859,gG:1.2,gQ:1.5,dynamic:1};
 near(B.calculate({...tb,loads:[{type:'point',mass:332/B.g,width:0,center:3.95}]}).ratios[1],0.972,0.001);
 near(B.calculate({...tb,loads:[{type:'point',mass:265/B.g,width:0,center:3.95}]}).ratios[1],0.264,0.001);
 // Below 0.75 phiMs there is no reduction.
 const low=B.calculate({...tb,loads:[{type:'point',mass:50/B.g,width:0,center:3.95}]});near(low.ratios[1],low.beams[0].u.maxV/tb.Vcap,1e-9);}

// Compression capacity for 460UB67.1 against an independent AS 4100 cl 6.2/6.3.3 hand calculation.
{const k=B.resolveState({...B.defaults(),effectiveLength:11.06}).compression;
 near(k.Ag,8467,1);near(k.kf,0.909,0.001);near(k.phiNs,2078.9,0.2);near(k.phiNcx,1732.9,0.5);near(k.phiNcy,180.5,0.3);
 // Restrained basis: deck restrains the minor axis.
 assert.equal(B.resolveState({...B.defaults(),...clamped,capBasis:'section'}).compression.phiNcy,null);}

// Inclined slings: compression combined with bending governs over plain bending, and is zero for vertical slings.
{const d=B.defaults(),v=B.calculate(d),i=B.calculate({...d,angle:30});
 assert.equal(v.ratios[3],0);assert.ok(i.ratios[3]>i.ratios[0]);assert.equal(i.governing,'Combined compression and bending');
 const b=i.beams[0],c=b.combined;near(c.N,Math.max(b.u.RA,b.u.RB)*Math.tan(Math.PI/6));
 near(b.uc,Math.max(c.N/c.phiNs+b.u.maxM/B.resolveState(d).sectionM,c.N/c.phiNcx+b.u.maxM/B.resolveState(d).sectionM,c.N/c.phiNcy+b.u.maxM/B.resolveState(d).Mcap));
 assert.ok(B.ceiling({...d,angle:30}).mass<B.ceiling(d).mass);
 // User-supplied capacities need phiNc once slings are inclined.
 const ver={...d,capBasis:'verified',Mcap:300,Vcap:600,angle:30};
 assert.ok(B.calculate(ver).errors.some(e=>e.includes('φNc')));
 const vr=B.calculate({...ver,Ncap:1000}).beams[0];near(vr.uc,vr.combined.N/1000+vr.u.maxM/300);
 assert.equal(B.calculate({...ver,angle:0}).errors.length,0);}

// Warnings: Le below the lug spacing, Le below 1.4 x lug spacing, no dynamic allowance, lug eccentricity.
{const d=B.defaults();
 assert.equal(B.calculate(d).warnings.filter(w=>w.startsWith('Lₑ')||w.startsWith('Effective length')).length,0);
 assert.ok(B.calculate({...d,effectiveLength:6}).warnings.some(w=>w.startsWith('Effective length')));
 assert.ok(B.calculate({...d,effectiveLength:7.9}).warnings.some(w=>w.includes('kl = 1.4')));
 assert.ok(B.calculate(d).warnings.some(w=>w.startsWith('Dynamic factor')));
 assert.ok(!B.calculate({...d,dynamic:1.2}).warnings.some(w=>w.startsWith('Dynamic factor')));
 assert.ok(!B.calculate({...d,gG:1,gQ:1}).warnings.some(w=>w.startsWith('Dynamic factor')));
 assert.ok(B.calculate({...d,angle:20}).warnings.some(w=>w.includes('lug eccentricity')));
 assert.equal(d.effectiveLength,11.06);}
console.log('Dynamic self-weight, bending-shear interaction (Tedds 0.972/0.264), compression capacity, inclined-sling interaction and warnings passed.');

// Lug eccentricity: inward sling force at the pin, e = d/2 + pin height above the centroid,
// adds a uniform sagging moment N* x e between the lugs, no shear, and Me L^2 / 8EI of deflection.
{const base={...B.defaults(),...clamped,capBasis:'section',o:0,dynamic:1,gG:1,gQ:1,loads:[{type:'point',mass:20,width:0,center:3.95}]};
 const st=B.resolveState(base);near(st.depth,453.8);
 const flat=B.calculate({...base,lugHeight:0,angle:0}).beams[0],vert=B.calculate({...base,angle:0}).beams[0];
 near(vert.Me,0);near(vert.u.maxM,flat.u.maxM);near(vert.v.maxD,flat.v.maxD);
 const inc=B.calculate({...base,angle:30}).beams[0];
 const N=Math.max(inc.u.RA,inc.u.RB)*Math.tan(Math.PI/6);near(inc.e,(453.8/2+90)/1000);near(inc.Me,N*0.3169);
 near(inc.u.maxM,vert.u.maxM+inc.Me,1e-6);near(inc.u.maxV,vert.u.maxV,1e-9);
 const EI=200000*1000*st.I*1e-12,Ns=Math.max(inc.v.RA,inc.v.RB)*Math.tan(Math.PI/6),MeS=Ns*0.3169;
 near(inc.v.maxD,vert.v.maxD+1000*MeS*7.9**2/(8*EI),0.05);
 // Pin height 0 still has d/2 of eccentricity; a higher pin gives more moment.
 near(B.calculate({...base,angle:30,lugHeight:0}).beams[0].e,0.4538/2);
 assert.ok(B.calculate({...base,angle:30,lugHeight:200}).beams[0].Me>inc.Me);
 // Custom sections use the entered depth; validation.
 const cust={...base,catalogueId:'custom',Mcap:399.33,Vcap:625.16,Ncap:1500,angle:30,depth:600};near(B.calculate(cust).beams[0].e,(300+90)/1000);
 assert.ok(B.calculate({...cust,depth:0}).errors.length);assert.equal(B.calculate({...cust,depth:0,angle:0}).errors.length,0);
 assert.ok(B.calculate({...base,lugHeight:-5}).errors.length);
 assert.ok(B.calculate({...base,angle:30}).warnings.some(w=>w.includes('90 mm above the top flange')&&w.includes('317 mm')));}
console.log('Lug eccentricity moment, deflection, depth and validation checks passed.');

// AS 4100 cl 5.6.3 effective length factors.
{const assert=require('assert');const d={...B.defaults(),catalogueId:'610UB125',L:9.9};
 const near=(a,b,t=1e-3)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
 near(B.leFactors(d).le,13.86);
 near(B.leFactors({...d,klPos:'below'}).le,9.9);
 const x=((611.6-2*19.6)/9900)*(19.6/(2*11.9))**3;
 near(B.leFactors({...d,leEnds:'FP'}).kt,1+x,1e-9);
 near(B.leFactors({...d,leEnds:'PP'}).kt,1+2*x,1e-9);
 near(B.leFactors({...d,kr:0.7}).kr,0.7,1e-12);
 near(B.leFactors({...d,kr:0.5}).kr,1,1e-12);
 assert.ok(!B.calculate({...d,klPos:'below',kr:0.85,effectiveLength:B.leFactors({...d,klPos:'below',kr:0.85}).le}).warnings.some(w=>w.startsWith('Effective length')));
 console.log('Effective length factors kt, kl, kr passed.');}

{
 // Boxed UB and cross-frame capacity bases (610UB125, 10.5 m beam, 9.9 m lugs).
 const base={...B.defaults(),L:9.9,o:0.3,loads:[{type:'udl',mass:29,width:7.5,center:4.95}],effectiveLength:13.86};
 const open=B.sectionState({...base,capBasis:'ltb'},'610UB125');
 const box=B.sectionState({...base,capBasis:'boxed',boxT:10,boxGrade:'350'},'610UB125');
 const p=B.sections.find(x=>x.id==='610UB125'),h=p.d-2*p.tf;
 near(box.sectionData.J,4*((p.bf-10)*(p.d-p.tf))**2/(2*(p.bf-10)/p.tf+2*(p.d-p.tf)/10),1e-3);
 near(box.mass,p.mass+2*10*h*0.00785,1e-9);
 assert.equal(box.sectionData.Iw,0);
 assert.equal(box.sectionData.fy,280); // lower of UB flange (280) and 10 mm Grade 350 plate (360)
 assert.ok(box.sectionData.J>200*p.J,'boxing raises J by orders of magnitude');
 assert.ok(box.Mcap>4*open.Mcap&&box.Mcap<=box.sectionM);
 assert.ok(B.ceiling(box).mass>B.ceiling(open).mass);
 assert.ok(B.validate({...base,capBasis:'boxed',boxT:0}).length);
 assert.ok(B.validate({...base,capBasis:'boxed',catalogueId:'custom'}).length);
 const fr=B.sectionState({...base,capBasis:'frames',frameSpacing:2.5,beamSep:4},'610UB125');
 assert.equal(fr.frames.n,4);near(fr.frames.seg,2.475);near(fr.frames.le,1.4*2.475,1e-9);
 near(fr.frames.Mgs,Math.PI**2*4000*2e5*Math.sqrt(p.I*p.Iy)/(1.4*9900)**2/2/1e6,1e-6);
 const wide=B.sectionState({...base,capBasis:'frames',frameSpacing:2.5,beamSep:6},'610UB125');
 near(wide.frames.Mgs/fr.frames.Mgs,1.5,1e-9);
 assert.ok(fr.Mcap>open.Mcap&&fr.Mcap<=fr.sectionM);
 const sparse=B.sectionState({...base,capBasis:'frames',frameSpacing:2.5,beamSep:0.2},'610UB125');
 assert.equal(sparse.frames.governs,'system');
 assert.ok(B.validate({...base,capBasis:'frames',n:1}).length);
 assert.ok(B.calculate(box).warnings.some(w=>w.startsWith('Twist restraint at the lugs')));
 assert.equal(B.defaults().beamSep,4);
 console.log('Boxed UB (Bredt J, mass, fy, capacity) and cross-frame (bay length, twin-beam system buckling, beam separation) checks passed.');
}


// Rounded regression fixture: 10.5 m beam, 9.9 m between lugs, 49.3 t across two beams.
// Reproduces the 100,000,000,000% display bug and a finite 16.27 t member ceiling.
{
 const base={...B.defaults(),L:9.9,o:.3,effectiveLength:13.86,loads:[
  {type:'udl',mass:45.1,width:6.4,center:4.95},
  {type:'udl',mass:2.1,width:.3,center:1.75},
  {type:'udl',mass:2.1,width:.3,center:8.15}]};
 const rows=B.hollowComparison(base),rhs=rows.find(q=>q.section.id==='H1x300x200x16');
 assert.equal(rows.length,B.sections.filter(p=>p.hollow).length);
 assert.equal(rhs.ratio,Infinity);
 assert.equal(rhs.shearCapacityExhausted,true);
 assert.equal(rhs.status,'exceeded');
 assert.match(rhs.trialGoverning,/zero reduced shear capacity/);
 assert.equal(rhs.ceilingGoverning,'Deflection');
 near(rhs.ceiling,16.27,.01);near(rhs.wll,10.85,.01);
 const shs=rows.find(q=>q.section.id==='H1x400x400x16');
 near(shs.payload,49.3);near(shs.ratio,.872,.001);near(shs.ceiling,56.96,.01);near(shs.wll,37.97,.01);
 assert.equal(shs.status,'within');assert.equal(shs.wllStatus,'exceeded');
 assert.equal(shs.trialGoverning,'Deflection');assert.equal(shs.ceilingGoverning,'Deflection');
 near(rhs.trial.hollowLe,19.8);
 near(B.sectionState({...base,effectiveLength:3},rhs.section.id).Mcap,rhs.trial.Mcap);
 assert.ok(B.sectionState({...base,effectiveLength:22},rhs.section.id).Mcap<rhs.trial.Mcap);
 // A finite ceiling remains valid even when the trial numerical utilisation is infinite.
 const payload=base.loads.reduce((sum,l)=>sum+l.mass,0);
 for(const q of rows){
  const selected=B.sectionState(base,q.section.id),main=B.comparison(selected);
  assert.equal(q.ratio,main.ratio);near(q.ceiling,main.ceiling);
  assert.equal(q.trialGoverning,main.trialGoverning);
  assert.equal(q.ceilingGoverning,main.ceilingGoverning);
  near(B.calculate(selected,q.ceiling/payload).ratio,1,1e-6);
  assert.ok(B.calculate(selected,(q.ceiling/payload)*1.001).ratio>1);
 }
 // Inclined slings and asymmetric sharing must also use the same compression model.
 for(const q of B.hollowComparison({...base,angle:30,share:60})){
  const selected=B.sectionState({...base,angle:30,share:60},q.section.id),main=B.comparison(selected);
  assert.equal(q.ratio,main.ratio);near(q.ceiling,main.ceiling);
  assert.equal(q.trialGoverning,main.trialGoverning);
 }
 // A general custom-beam overload remains a failure in the solver, not a passing sentinel.
 const custom={...B.defaults(),catalogueId:'custom',capBasis:'verified',Mcap:5,Vcap:50,loads:[{type:'point',mass:50,width:0,center:3.95}]};
 assert.equal(B.calculate(custom).ratio,Infinity);
 assert.equal(B.comparison(custom).status,'exceeded');
 console.log('Hollow screenshot regression, hard shear failure, effective-length floor, ceiling consistency and inclined sling comparison passed.');
}
