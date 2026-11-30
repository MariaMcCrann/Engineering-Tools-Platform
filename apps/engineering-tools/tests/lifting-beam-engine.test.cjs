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
 assert.ok(B.sectionState({...state,effectiveLength:15},section.id).Mcap<B.sectionState({...state,effectiveLength:3},section.id).Mcap);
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
assert.ok(B.calculate({...restrained,restraintConfirmed:true,restraintDetail:'   '}).errors.length);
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
