# Lifting Lugs

Available in Structures > Lifting Lugs and at `/lifting-lugs`. The calculator is a buildless static page served from `public/calculators/lifting-lugs` and embedded the same way as Lifting Beams.

## What it checks

Top lugs (single padeye to the hook, or two lugs with a 2-leg bridle) and bottom lugs (where the load is shackled on), each with:

* Lug plate: net section at the hole (AS 4100 7.2, applied to the net area for yield and fracture), ply bearing and tear-out (9.2.2.4), double plane shear using the ASME BTH-1 3-3.3.1 shear plane geometry with AS 4100 shear yield 0.6fy, the three pin plate rules of 7.5, and combined elastic stress at the base section.
* Pin or shackle: shackle WLL against the static sling force, jaw fit and centring, hole clearance; or a custom pin in double shear and bending.
* Weld to flange or base plate: fillet welds as lines (9.7.3.10, SP or GP) with vector sum stresses, or CJP at parent plate capacity. Minimum fillet size warning from Table 9.7.3.2.
* Bolted base plate option: bolt tension, shear and interaction (9.3.2), elastic group distribution with a prying factor, base plate and beam flange bending, pitch and edge distance warnings.
* Local beam: web yielding using the 5.13.3 dispersion applied in tension; flange local bending to AISC 360 J10.1 for a lug across an unstiffened flange.
* Maximum out of plane sling angle (solved numerically) and a proof load ratio against nominal capacity.

A quick overall beam check is included for the beam hanging from these lugs: section bending, LTB (5.6.1.1), web shear, sling compression (6.3) and a linear combined check, with section properties derived from d, bf, tf and tw (root radii ignored). Full beam design belongs in Lifting Beams, which the page links to.

## Load basis

Static sling force S comes from the beam WLL, rigging weight and sling angles. Design action P* = γ × δ × S, factored once. Defaults γ = 1.5, δ = 1.25 and proof 2.0 × WLL are editable placeholders: secondary sources quote AS 4991 as requiring a minimum 1.5 × design load and a 2 × WLL proof test up to 10 t, with dynamic factors from AS 1418.1. Confirm against the standards for each job.

## Data and limits

Plate yield follows AS/NZS 3678 by thickness (250 and 350 grades). Shackle sizes are typical published bow shackle data; confirm against the supplier's sheet. Not covered: clevis plates for a custom pin, lamellar tearing, fatigue, deflection.

## Origin

Replaces the McEwan Bridge and V1 lug spreadsheets. Issues corrected from those sheets: sling tension used cos(β) instead of cos(β/2) for the included angle, the maximum out of plane angle used SINH instead of ASIN, capacity factors were applied twice or not at all, and loads were factored twice (load combination × FOS).

## Saved inputs

Inputs persist in the browser. Copy inputs / Load saved inputs moves a case between machines as JSON. Copy calc sheet produces a plain text record of the beam and both lugs.
