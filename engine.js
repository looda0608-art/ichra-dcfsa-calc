/* ICHRA Affordability & DCFSA Calculator — pure calculation engine
   2026 and 2027 federal figures. No DOM, no network. Runs in the browser, QuickJS and Node.

   Sources
     26 U.S.C. § 36B / 26 CFR 1.36B-2(c)(5)  — ICHRA affordability, PTC eligibility
     Rev. Proc. 2025-25  — 2026 required contribution percentage 9.96% + applicable percentage table
     Rev. Proc. 2026-26  — 2027 required contribution percentage 10.22% + applicable percentage table
     Rev. Proc. 2025-26  — 2026 § 4980H amounts ($3,340 / $5,010)
     Rev. Proc. 2026-22  — 2027 § 4980H amounts ($3,780 / $5,670)
     HHS poverty guidelines 2025 (for 2026 coverage) and 2026 (for 2027 coverage)
     26 U.S.C. § 129 as amended by P.L. 119-21 § 70404 — DCFSA $7,500 ($3,750 MFS) from 2026, not indexed
     26 U.S.C. § 21 as amended by P.L. 119-21 § 70405 — CDCC 50%→35%→20% rate schedule from 2026
     IRS Pub 503 (2026) and Instructions for Form 2441 (2026) — reduced dollar limit
     Rev. Proc. 2025-32 (2026) / Rev. Proc. 2026-35 (2027) — brackets and standard deduction
     SSA — wage base $184,500 (2026) / $192,300 (2027)
*/
(function (root) {
  'use strict';

  var FPL_2025 = {
    '48': [15650, 21150, 26650, 32150, 37650, 43150, 48650, 54150], add: 5500,
    AK: [19550, 26430, 33310, 40190, 47070, 53950, 60830, 67710], addAK: 6880,
    HI: [17990, 24320, 30650, 36980, 43310, 49640, 55970, 62300], addHI: 6330
  };
  var FPL_2026 = {
    '48': [15960, 21640, 27320, 33000, 38680, 44360, 50040, 55720], add: 5680,
    AK: [19950, 27050, 34150, 41250, 48350, 55450, 62550, 69650], addAK: 7100,
    HI: [18360, 24890, 31420, 37950, 44480, 51010, 57540, 64070], addHI: 6530
  };

  function fplTable(year) { return year === 2027 ? FPL_2026 : FPL_2025; }
  function fplAdd(table, region) {
    return region === 'AK' ? table.addAK : region === 'HI' ? table.addHI : table.add;
  }

  var DATA = {
    2026: {
      year: 2026,
      affordPct: 0.0996,                                   // Rev. Proc. 2025-25 §3.02
      ptcTable: [
        [0.00, 1.33, 0.0210, 0.0210],
        [1.33, 1.50, 0.0314, 0.0419],
        [1.50, 2.00, 0.0419, 0.0660],
        [2.00, 2.50, 0.0660, 0.0844],
        [2.50, 3.00, 0.0844, 0.0996],
        [3.00, 4.00, 0.0996, 0.0996]
      ],
      fplSafeHarbor: { '48': 129.89, AK: 162.26, HI: 149.31 }, // 9.96% x 2025 FPL(1) / 12, rounded down
      fplSingle: { '48': 15650, AK: 19550, HI: 17990 },
      fplYear: 2025,
      esrp: { a: 3340, b: 5010 },                           // Rev. Proc. 2025-26 §2
      dcfsa: { limit: 7500, mfs: 3750, hce: 160000 },       // IRC §129(a)(2) post-OBBBA; HCE prior-year threshold
      ssWageBase: 184500,
      stdDed: { single: 16100, mfj: 32200, hoh: 24150, mfs: 16100 },
      brackets: {
        mfj: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [Infinity, 0.37]],
        hoh: [[17700, 0.10], [67450, 0.12], [105700, 0.22], [201750, 0.24], [256200, 0.32], [640600, 0.35], [Infinity, 0.37]],
        single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [Infinity, 0.37]],
        mfs: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [384350, 0.35], [Infinity, 0.37]]
      },
      cdcc: { max: 0.50, floor1: 0.35, floor2: 0.20, start: 15000, step1: 2000, start2: 75000, start2Joint: 150000, step2: 2000, step2Joint: 4000, limit1: 3000, limit2: 6000 },
      addlMedicare: { mfj: 250000, mfs: 125000, single: 200000, hoh: 200000 }
    },
    2027: {
      year: 2027,
      affordPct: 0.1022,                                    // Rev. Proc. 2026-26 §3.02
      ptcTable: [
        [0.00, 1.33, 0.0215, 0.0215],
        [1.33, 1.50, 0.0323, 0.0430],
        [1.50, 2.00, 0.0430, 0.0678],
        [2.00, 2.50, 0.0678, 0.0866],
        [2.50, 3.00, 0.0866, 0.1022],
        [3.00, 4.00, 0.1022, 0.1022]
      ],
      fplSafeHarbor: { '48': 135.93, AK: 169.91, HI: 156.37 }, // 10.22% x 2026 FPL(1) / 12
      fplSingle: { '48': 15960, AK: 19950, HI: 18360 },
      fplYear: 2026,
      esrp: { a: 3780, b: 5670 },                           // Rev. Proc. 2026-22 §2
      dcfsa: { limit: 7500, mfs: 3750, hce: 170000 },
      ssWageBase: 192300,
      stdDed: { single: 16600, mfj: 33200, hoh: 24925, mfs: 16600 },
      brackets: {
        mfj: [[25600, 0.10], [104050, 0.12], [218250, 0.22], [416650, 0.24], [529100, 0.32], [793650, 0.35], [Infinity, 0.37]],
        hoh: [[18250, 0.10], [69650, 0.12], [109100, 0.22], [208300, 0.24], [264550, 0.32], [661350, 0.35], [Infinity, 0.37]],
        single: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [661375, 0.35], [Infinity, 0.37]],
        mfs: [[12800, 0.10], [52025, 0.12], [109125, 0.22], [208325, 0.24], [264550, 0.32], [396825, 0.35], [Infinity, 0.37]]
      },
      cdcc: { max: 0.50, floor1: 0.35, floor2: 0.20, start: 15000, step1: 2000, start2: 75000, start2Joint: 150000, step2: 2000, step2Joint: 4000, limit1: 3000, limit2: 6000 },
      addlMedicare: { mfj: 250000, mfs: 125000, single: 200000, hoh: 200000 }
    }
  };

  function r2(x) { var v = x + (x >= 0 ? 1 : -1) * 1e-9; return Math.round(v * 100) / 100; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function num(x) { var v = Number(x); return isFinite(v) ? v : 0; }
  function getData(year) { return DATA[year === 2027 ? 2027 : 2026]; }

  /* ---------- Federal poverty line ---------- */
  function fplAmount(year, region, size) {
    var t = fplTable(year);
    var reg = (region === 'AK' || region === 'HI') ? region : '48';
    var n = Math.max(1, Math.floor(num(size) || 1));
    var arr = t[reg];
    if (n <= 8) return arr[n - 1];
    return arr[7] + (n - 8) * fplAdd(t, reg);
  }

  /* ---------- ACA applicable percentage (interpolated inside a band) ---------- */
  function applicablePct(D, fplRatio) {
    if (!(fplRatio > 0)) return D.ptcTable[0][2];
    var t = D.ptcTable;
    for (var i = 0; i < t.length; i++) {
      var row = t[i];
      var last = i === t.length - 1;
      if (fplRatio >= row[0] && (last ? fplRatio <= row[1] : fplRatio < row[1])) {
        var p0 = row[2], p1 = row[3];
        if (row[1] === row[0] || p0 === p1) return p0;
        return p0 + (p1 - p0) * (fplRatio - row[0]) / (row[1] - row[0]);
      }
    }
    return t[t.length - 1][3];
  }

  /* ---------- ICHRA affordability -------------------------------------------------- */
  function computeIchra(s) {
    s = s || {};
    var D = getData(num(s.year));
    var income = Math.max(0, num(s.income));
    var size = Math.max(1, Math.floor(num(s.size) || 1));
    var region = (s.region === 'AK' || s.region === 'HI') ? s.region : '48';
    var lcsp = Math.max(0, num(s.lcsp));
    var mode = s.mode === 'percent' ? 'percent' : 'dollar';
    var contribRaw = Math.max(0, num(s.contrib));
    var contribMonthly = mode === 'percent' ? r2(lcsp * contribRaw / 100) : r2(contribRaw);
    var contribAnnual = r2(contribMonthly * 12);

    var pct = D.affordPct;
    var maxAffMonthly = r2(income * pct / 12);
    var requiredMonthly = Math.max(0, r2(lcsp - contribMonthly));
    var requiredAnnual = r2(requiredMonthly * 12);
    var sharePct = income > 0 ? requiredAnnual / income : null;
    var affordable = requiredMonthly <= maxAffMonthly + 0.005;
    var headroomMonthly = r2(maxAffMonthly - requiredMonthly);           // + = room, - = over the line
    var minContrib = Math.max(0, r2(lcsp - maxAffMonthly));             // employer $ needed to reach affordability
    var contribShortfall = affordable ? 0 : r2(Math.max(0, minContrib - contribMonthly));
    var contribSurplus = affordable ? r2(Math.max(0, contribMonthly - minContrib)) : 0;

    var fplSafeLimit = D.fplSafeHarbor[region];
    var fplSafePass = requiredMonthly <= fplSafeLimit + 0.005;
    var hourly = num(s.hourly);
    var rateOfPayLimit = hourly > 0 ? r2(hourly * 130 * pct) : null;
    var rateOfPayPass = rateOfPayLimit === null ? null : requiredMonthly <= rateOfPayLimit + 0.005;

    var fplAmt = fplAmount(num(s.year), region, size);
    var fplRatio = income > 0 ? income / fplAmt : 0;
    var fpl400 = r2(fplAmt * 4);

    var slcsp = num(s.slcsp) > 0 ? num(s.slcsp) : lcsp;
    var ptc = 0;
    var applPct = null;
    var ptcNote = '';
    if (affordable) {
      ptcNote = 'Affordable offer: no premium tax credit for the employee or their household, whether or not they enroll.';
    } else if (fplRatio < 1) {
      ptcNote = 'Household income is below 100% FPL, so the premium tax credit is generally not available (Medicaid expansion states usually route adults to Medicaid). The former exception for lawfully present immigrants who are not eligible for Medicaid was repealed for 2026 and later by P.L. 119-21 §71302.';
    } else if (fplRatio > 4) {
      ptcNote = 'Household income is above 400% FPL (' + fpl400.toFixed(0) + '). The enhanced subsidy range has expired for 2026-2027, so the 400% cliff applies and no premium tax credit is available.';
    } else {
      applPct = applicablePct(D, fplRatio);
      ptc = Math.max(0, r2(slcsp * 12 - income * applPct));
      ptcNote = 'Unaffordable offer: the employee may opt out of the ICHRA and claim the premium tax credit. Estimate assumes the benchmark silver premium is ' + (slcsp * 12).toFixed(2) + ' a year.';
    }

    var ft = Math.max(0, Math.floor(num(s.ftEmployees)));
    var ptcCount = Math.max(0, Math.floor(num(s.ptcCount)));
    var esrpCap = r2(Math.max(0, ft - 30) * D.esrp.a);
    var esrpPerEmployee = D.esrp.b;
    var esrpExposure = 0;
    /* No §4980H payment below 50 full-time employees (not an ALE), and none for an employee whose
       offer meets an affordability safe harbor, as the guide on the page states. */
    var isAle = ft >= 50;
    var safeHarborMet = fplSafePass || rateOfPayPass === true;
    if (!affordable && ptcCount > 0 && isAle && !safeHarborMet) {
      esrpExposure = r2(Math.min(ptcCount * esrpPerEmployee, esrpCap));
    }

    var ficaSaved = r2(contribAnnual * 0.0765);
    var salaryEquivalent = r2(contribAnnual / 1.0765);      // wage dollars that cost the same after employer FICA

    return {
      ok: true,
      data: D,
      year: D.year,
      affordPct: pct,
      income: income, size: size, region: region, lcsp: lcsp, mode: mode, contribRaw: contribRaw,
      contribMonthly: contribMonthly, contribAnnual: contribAnnual,
      maxAffMonthly: maxAffMonthly, maxAffAnnual: r2(maxAffMonthly * 12),
      requiredMonthly: requiredMonthly, requiredAnnual: requiredAnnual,
      sharePct: sharePct,
      affordable: affordable,
      headroomMonthly: headroomMonthly, headroomAnnual: r2(headroomMonthly * 12),
      minContrib: minContrib, contribShortfall: contribShortfall, contribSurplus: contribSurplus,
      fplSafeLimit: fplSafeLimit, fplSafePass: fplSafePass,
      hourly: hourly, rateOfPayLimit: rateOfPayLimit, rateOfPayPass: rateOfPayPass,
      fplAmt: fplAmt, fplRatio: fplRatio, fpl400: fpl400,
      slcsp: slcsp, applicPct: applPct, ptcEligible: !affordable && ptc > 0, ptc: ptc, ptcNote: ptcNote,
      ftEmployees: ft, ptcCount: ptcCount, esrpA: D.esrp.a, esrpB: D.esrp.b,
      esrpCap: esrpCap, esrpExposure: esrpExposure, isAle: isAle, safeHarborMet: safeHarborMet,
      ficaSaved: ficaSaved, salaryEquivalent: salaryEquivalent
    };
  }

  /* ---------- Tax tables ---------- */
  function federalTax(year, filing, taxable) {
    var D = getData(year);
    var b = D.brackets[filing] || D.brackets.single;
    var tax = 0, prev = 0;
    for (var i = 0; i < b.length; i++) {
      var top = b[i][0], rate = b[i][1];
      if (taxable > prev) {
        var slice = Math.min(taxable, top) - prev;
        tax += Math.max(0, slice) * rate;
      }
      prev = top;
      if (taxable <= top) break;
    }
    return r2(tax);
  }

  function marginalRate(year, filing, taxable) {
    var D = getData(year);
    var b = D.brackets[filing] || D.brackets.single;
    for (var i = 0; i < b.length; i++) {
      if (taxable <= b[i][0]) return b[i][1];
    }
    return 0.37;
  }

  function cdccRate(year, filing, agi) {
    var D = getData(year);
    var c = D.cdcc;
    var joint = filing === 'mfj';
    var rate = c.max;
    if (agi > c.start) {
      var steps1 = Math.ceil((agi - c.start) / c.step1 - 1e-9);
      rate = Math.max(c.floor1, c.max - 0.01 * steps1);
    }
    var start2 = joint ? c.start2Joint : c.start2;
    var step2 = joint ? c.step2Joint : c.step2;
    if (agi > start2) {
      var steps2 = Math.ceil((agi - start2) / step2 - 1e-9);
      rate = Math.max(c.floor2, rate - 0.01 * steps2);
    }
    return Math.round(Math.max(c.floor2, rate) * 1000) / 1000;
  }

  function ficaEmployee(year, filing, wage) {
    var D = getData(year);
    var w = Math.max(0, num(wage));
    var ss = Math.min(w, D.ssWageBase) * 0.062;
    var med = w * 0.0145;
    var thr = D.addlMedicare[filing] !== undefined ? D.addlMedicare[filing] : 200000;
    var addl = Math.max(0, w - thr) * 0.009;
    return r2(ss + med + addl);
  }

  /* ---------- DCFSA / child care credit -------------------------------------------- */
  /* One scenario: what the household's federal income tax, credit and FICA are when the
     household excludes E through a DCFSA (the election itself is what the user chose). */
  function scenarioDcfsa(year, filing, yourWages, spouseWages, otherIncome, persons, expenses, E, yourElect, spouseElect, stateRate) {
    var D = getData(year);
    var married = filing === 'mfj';
    var exYou = Math.min(E, Math.max(0, yourElect));
    var exSpouse = Math.max(0, E - exYou);
    if (!married) exSpouse = 0;
    var wY = Math.max(0, yourWages - exYou);
    var wS = Math.max(0, spouseWages - exSpouse);
    var agi = wY + wS + Math.max(0, otherIncome);
    var std = D.stdDed[filing] !== undefined ? D.stdDed[filing] : D.stdDed.single;
    var taxable = Math.max(0, agi - std);
    var fedTax = federalTax(year, filing, taxable);
    var rate = cdccRate(year, filing, agi);
    var dollarLimit = persons >= 2 ? D.cdcc.limit2 : D.cdcc.limit1;
    var reducedLimit = Math.max(0, dollarLimit - E);
    var earnedLimit = married ? Math.min(yourWages, spouseWages) : yourWages;
    /* Expenses reimbursed through the DCFSA cannot be claimed again for the credit (Form 2441
       line 30: "Don't include ... any benefits shown on line 28"), so only the unreimbursed part
       counts. Married filing separately: no credit (IRC §21(e)(2); living-apart exception aside). */
    var creditBase = filing === 'mfs' ? 0 : Math.max(0, Math.min(expenses - E, reducedLimit, earnedLimit));
    var credit = Math.min(r2(rate * creditBase), fedTax);
    var fica = r2(ficaEmployee(year, filing, wY) + (married ? ficaEmployee(year, filing, wS) : 0));
    var state = r2(Math.max(0, stateRate) / 100 * agi);
    return {
      E: E, exYou: exYou, exSpouse: exSpouse, agi: agi, taxable: taxable, fedTax: fedTax,
      rate: rate, dollarLimit: dollarLimit, reducedLimit: reducedLimit, creditBase: creditBase,
      credit: credit, fica: fica, state: state, net: r2(fedTax - credit + fica + state)
    };
  }

  function computeDcfsa(s) {
    s = s || {};
    var D = getData(num(s.year));
    var year = D.year;
    var filing = ['mfj', 'hoh', 'mfs'].indexOf(s.filing) >= 0 ? s.filing : 'single';
    var married = filing === 'mfj';
    var yourWages = Math.max(0, num(s.yourWages));
    var spouseWages = married ? Math.max(0, num(s.spouseWages)) : 0;
    var otherIncome = Math.max(0, num(s.otherIncome));
    var persons = num(s.persons) >= 2 ? 2 : 1;
    var expenses = Math.max(0, num(s.expenses));
    var planCapIn = num(s.planCap) > 0 ? num(s.planCap) : D.dcfsa.limit;
    var statCap = filing === 'mfs' ? D.dcfsa.mfs : D.dcfsa.limit;
    var cap = Math.min(statCap, planCapIn);
    var earnedLimit = married ? Math.min(yourWages, spouseWages) : yourWages;
    var yourElection = Math.max(0, num(s.yourElection));
    var spouseElection = married ? Math.max(0, num(s.spouseElection)) : 0;
    var totalElection = yourElection + spouseElection;
    var stateRate = Math.max(0, num(s.stateRate));
    var payPeriods = Math.max(1, Math.round(num(s.payPeriods) || 26));

    var maxExclusion = Math.max(0, Math.min(cap, expenses, earnedLimit));
    var allowedExclusion = Math.min(totalElection, maxExclusion);
    var excessElection = r2(Math.max(0, totalElection - allowedExclusion));
    var overStatCap = r2(Math.max(0, totalElection - statCap));

    function netFor(yourElect, spouseElect) {
      var tot = yourElect + spouseElect;
      var E = Math.max(0, Math.min(tot, maxExclusion));
      var sc = scenarioDcfsa(year, filing, yourWages, spouseWages, otherIncome, persons, expenses, E, yourElect, spouseElect, stateRate);
      sc.election = tot;
      sc.excess = r2(Math.max(0, tot - E));
      return sc;
    }

    var base = scenarioDcfsa(year, filing, yourWages, spouseWages, otherIncome, persons, expenses, 0, 0, 0, stateRate); // no DCFSA at all
    base.election = 0; base.excess = 0;
    var current = netFor(yourElection, spouseElection);
    current.savings = r2(base.net - current.net);
    current.breakdown = {
      fedSaved: r2(base.fedTax - current.fedTax),
      ficaSaved: r2(base.fica - current.fica),
      stateSaved: r2(base.state - current.state),
      creditLost: r2(base.credit - current.credit)
    };
    current.effectiveRate = current.E > 0 ? (current.savings / current.E) : 0;

    /* Optimiser: vary YOUR election in $50 steps from 0 up to the maximum the limits allow;
       the spouse's election stays as entered. The child care credit and the change in AGI
       (which can move the credit rate) are recomputed for every step. */
    var maxYour = Math.max(0, maxExclusion - spouseElection);
    if (spouseElection > maxExclusion) maxYour = 0;
    var bestElect = 0, bestNet = base.net, bestSc = null;
    var steps = Math.round(maxYour / 50);
    for (var i = 0; i <= steps; i++) {
      var e = Math.min(maxYour, i * 50);
      var sc = netFor(e, spouseElection);
      if (sc.net < bestNet - 0.004 || (Math.abs(sc.net - bestNet) <= 0.004 && e < bestElect)) {
        bestNet = sc.net; bestElect = e; bestSc = sc;
      }
    }
    if (bestSc === null) { bestSc = netFor(0, spouseElection); }
    bestSc.savings = r2(base.net - bestSc.net);
    bestSc.breakdown = {
      fedSaved: r2(base.fedTax - bestSc.fedTax),
      ficaSaved: r2(base.fica - bestSc.fica),
      stateSaved: r2(base.state - bestSc.state),
      creditLost: r2(base.credit - bestSc.credit)
    };
    bestSc.effectiveRate = bestSc.E > 0 ? (bestSc.savings / bestSc.E) : 0;

    /* Scenario rows for the comparison table */
    var candidates = [0, 3000, 5000, 6000, statCap, bestElect + spouseElection];
    var seen = {}, rows = [];
    candidates.forEach(function (c) {
      var v = Math.round(Math.max(0, Math.min(statCap, c)));
      if (!seen[v]) { seen[v] = 1; rows.push(v); }
    });
    rows.sort(function (a, b) { return a - b; });
    var table = rows.map(function (tot) {
      var yr = Math.max(0, Math.min(tot, Math.max(0, tot - spouseElection)));
      var sc = netFor(yr, Math.min(spouseElection, tot));
      return {
        election: tot, exclusion: sc.E, credit: sc.credit, creditRate: sc.rate,
        fedTax: sc.fedTax, fica: sc.fica, net: sc.net,
        savings: r2(base.net - sc.net), effectiveRate: sc.E > 0 ? r2((base.net - sc.net) / sc.E * 1000) / 1000 : 0,
        recommended: Math.abs(tot - (bestElect + spouseElection)) < 0.5
      };
    });

    var std = D.stdDed[filing] !== undefined ? D.stdDed[filing] : D.stdDed.single;
    var margRate = marginalRate(year, filing, Math.max(0, base.agi - std));

    return {
      ok: true, data: D, year: year, filing: filing, married: married, mfsNoCredit: filing === 'mfs',
      yourWages: yourWages, spouseWages: spouseWages, otherIncome: otherIncome,
      persons: persons, expenses: expenses,
      planCap: cap, planCapInput: planCapIn, statCap: statCap, cap: cap, earnedLimit: earnedLimit,
      yourElection: yourElection, spouseElection: spouseElection, totalElection: totalElection,
      maxExclusion: maxExclusion, allowedExclusion: allowedExclusion,
      excessElection: excessElection, overStatCap: overStatCap,
      stateRate: stateRate, payPeriods: payPeriods,
      base: base, current: current,
      best: bestSc, bestYourElection: bestElect, bestHouseholdElection: bestElect + spouseElection,
      bestPerPaycheck: r2(bestElect / payPeriods),
      cdccRateBase: base.rate, cdccDollarLimit: persons >= 2 ? D.cdcc.limit2 : D.cdcc.limit1,
      marginalFederal: margRate,
      table: table,
      hceThreshold: D.dcfsa.hce,
      ssWageBase: D.ssWageBase
    };
  }

  root.ICHRA_DCFSA = {
    DATA: DATA,
    fplTable: fplTable,
    fplAmount: fplAmount,
    applicablePct: applicablePct,
    computeIchra: computeIchra,
    computeDcfsa: computeDcfsa,
    federalTax: federalTax,
    marginalRate: marginalRate,
    cdccRate: cdccRate,
    ficaEmployee: ficaEmployee,
    scenarioDcfsa: scenarioDcfsa
  };
})(typeof window !== 'undefined' ? window : globalThis);
