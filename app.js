/* ICHRA Affordability & DCFSA Calculator — UI layer (reads the inputs, renders the results) */
(function () {
  'use strict';
  var M = window.ICHRA_DCFSA;
  var activeTab = 'ichra';

  function $(id) { return document.getElementById(id); }
  function vals(id) { return $(id) ? $(id).value : ''; }
  function n(id) { var v = parseFloat(String(vals(id)).replace(/,/g, '')); return isFinite(v) ? v : 0; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function money(x, dec) {
    var d = dec === undefined ? 0 : dec;
    var neg = x < 0; var a = Math.abs(x).toFixed(d);
    var p = a.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '−$' : '$') + p.join('.');
  }
  function money2(x) { return money(x, 2); }
  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 2 : d) + '%'; }
  function signedMoney(x, d) { return (x > 0 ? '+' : x < 0 ? '−' : '') + money(Math.abs(x), d === undefined ? 0 : d).replace('$', '$'); }

  /* ───────────── ICHRA ───────────── */
  var ICHRA_DEFAULT = { iYear: '2026', iIncome: '60000', iSize: '1', iRegion: '48', iLcsp: '600', iMode: 'dollar', iContrib: '300', iSlcsp: '', iHourly: '', iFt: '60', iPtc: '1' };
  var ICHRA_SAMPLE = { iYear: '2027', iIncome: '50000', iSize: '1', iRegion: '48', iLcsp: '615', iMode: 'dollar', iContrib: '100', iSlcsp: '615', iHourly: '20', iFt: '80', iPtc: '3' };

  function readIchra() {
    return {
      year: parseInt(vals('iYear'), 10) === 2027 ? 2027 : 2026,
      income: Math.max(0, n('iIncome')),
      size: Math.max(1, Math.min(12, Math.round(n('iSize')) || 1)),
      region: vals('iRegion') || '48',
      lcsp: Math.max(0, n('iLcsp')),
      mode: vals('iMode') === 'percent' ? 'percent' : 'dollar',
      contrib: Math.max(0, n('iContrib')),
      slcsp: Math.max(0, n('iSlcsp')),
      hourly: Math.max(0, n('iHourly')),
      ftEmployees: Math.max(0, Math.round(n('iFt'))),
      ptcCount: Math.max(0, Math.round(n('iPtc')))
    };
  }

  function renderIchra() {
    var s = readIchra();
    var r = M.computeIchra(s);
    var D = r.data;
    var yr = r.year;

    /* year note */
    var note = $('iYearNote');
    if (note) note.innerHTML = '<strong>' + yr + ' plan year:</strong> affordability percentage ' + pct(r.affordPct, 2) +
      ' (Rev. Proc. ' + (yr === 2027 ? '2026-26' : '2025-25') + ') · single-person FPL $' + r.fplAmt.toLocaleString('en-US') +
      ' (' + D.fplYear + ' HHS guidelines) · FPL safe harbor ' + money2(r.fplSafeLimit) + '/mo.';

    /* verdict */
    var v = $('iVerdict'), vtag = $('iVerdictTag'), vbig = $('iVerdictBig'), vsub = $('iVerdictSub');
    if (r.affordable) {
      v.className = 'verdict ok';
      vtag.textContent = 'Affordable';
      vbig.textContent = 'Affordable: the employee share is ' + money2(r.requiredMonthly) + '/mo, ' + money2(Math.abs(r.headroomMonthly)) + ' under the ' + yr + ' limit';
      vsub.textContent = pct(r.affordPct, 2) + ' of ' + money(r.income) + ' divided by 12 is ' + money2(r.maxAffMonthly) + ' a month. ' +
        'The employee\'s required contribution is ' + money2(r.requiredMonthly) + ' (' + money2(r.lcsp) + ' lowest-cost Silver plan − ' + money2(r.contribMonthly) + ' ICHRA).' +
        (r.ptcNote ? ' ' + r.ptcNote : '');
    } else {
      v.className = 'verdict bad';
      vtag.textContent = 'Not affordable';
      vbig.textContent = 'Not affordable: the employee share is ' + money2(Math.abs(r.headroomMonthly)) + '/mo over the ' + yr + ' limit';
      vsub.textContent = 'Raise the ICHRA to ' + money2(r.minContrib) + '/mo (+' + money2(r.contribShortfall) + ') to pass the test' +
        (r.ptc > 0 ? ', or the employee can decline the ICHRA and claim an estimated ' + money(r.ptc) + ' premium tax credit.' : '. ' + r.ptcNote);
    }

    /* stats */
    $('iStats').innerHTML =
      stat('Employee share', money2(r.requiredMonthly), money(r.requiredAnnual) + '/yr' + (r.sharePct !== null ? ' · ' + pct(r.sharePct, 2) + ' of household income' : ''), 'acc') +
      stat('Affordable limit', money2(r.maxAffMonthly) + '', pct(r.affordPct, 2) + ' of ' + money(r.income) + ' ÷ 12', '') +
      stat(r.affordable ? 'Headroom' : 'Shortfall', (r.affordable ? '' : '−') + money2(Math.abs(r.headroomMonthly)), 'per month against the limit', r.affordable ? 'pos' : 'warn') +
      stat('Min. employer contribution', money2(r.minContrib), 'monthly, to make the offer affordable', '');

    /* safe harbors */
    var fplLine = '<li>FPL safe harbor: <b>' + money2(r.fplSafeLimit) + '/mo</b> max employee share — <b>' + (r.fplSafePass ? 'met' : 'not met') + '</b> (required ' + money2(r.requiredMonthly) + ')</li>';
    var ropLine = r.rateOfPayLimit !== null
      ? '<li>Rate-of-pay: <b>' + money2(r.rateOfPayLimit) + '/mo</b> (' + money(r.hourly) + '/h × 130 × ' + pct(r.affordPct, 2) + ') — <b>' + (r.rateOfPayPass ? 'met' : 'not met') + '</b></li>'
      : '<li>Rate-of-pay: enter an hourly rate above to test ' + 'hourly rate × 130 × ' + pct(r.affordPct, 2) + '.</li>';
    var w2Line = '<li>W-2 safe harbor: Box 1 wages × ' + pct(r.affordPct, 2) + ' ÷ 12 must be at least the employee share.</li>';
    $('iSafeBox').innerHTML = '<h4>Safe harbors (ALE)</h4><ul>' + fplLine + ropLine + w2Line + '</ul>';

    $('iPtcBox').innerHTML = '<h4>Premium tax credit if the employee opts out</h4>' +
      '<p><b>' + (r.ptc > 0 ? money(r.ptc) + ' a year' : '$0') + '</b>' +
      (r.applicPct !== null ? ' — applicable percentage ' + pct(r.applicPct, 2) + ' at ' + Math.round(r.fplRatio * 100) + '% FPL' : '') + '</p>' +
      '<p>' + esc(r.ptcNote) + '</p>';

    $('iEsrpBox').innerHTML = '<h4>§4980H exposure (ALE, 50+ full-time)</h4>' +
      '<p><b>' + money(r.esrpExposure) + '</b> estimated for ' + yr + ' with ' + r.ftEmployees + ' full-time employees and ' + r.ptcCount + ' expected to claim the credit.</p>' +
      '<p>§4980H(b): ' + money(r.esrpB) + ' per employee who gets a PTC. §4980H(a) ceiling: (' + r.ftEmployees + ' − 30) × ' + money(r.esrpA) + ' = ' + money(r.esrpCap) + '. No exposure if the offer is affordable, or below 50 full-time employees.</p>' +
      (!r.isAle ? '<p><b>Not an ALE:</b> fewer than 50 full-time employees entered, so no §4980H payment is estimated.</p>'
        : (!r.affordable && r.safeHarborMet ? '<p><b>Safe harbor met:</b> the FPL or rate-of-pay safe harbor covers this employee share, so no §4980H(b) payment is estimated even though the household-income test fails.</p>' : ''));

    $('iCostBox').innerHTML = '<h4>What the contribution costs</h4>' +
      '<p><b>' + money(r.contribAnnual) + '/yr</b> — not wages: not subject to the 7.65% employer FICA, deductible, and tax-free to the employee for premiums and 213(d) medical costs.</p>' +
      '<p>Employer FICA avoided vs the same dollars as cash wages: <b>' + money2(r.ficaSaved) + '</b>. A salary raise costing the same after payroll tax: <b>' + money(r.salaryEquivalent) + '</b>.</p>';

    /* scenario table */
    var points = [
      { c: 0, label: '$0 (no ICHRA)' },
      { c: r.lcsp * 0.25, label: '25% of LCSP' },
      { c: r.lcsp * 0.50, label: '50% of LCSP' },
      { c: r.lcsp * 0.75, label: '75% of LCSP' },
      { c: r.lcsp, label: '100% of LCSP' },
      { c: r.minContrib, label: 'Minimum to be affordable' },
      { c: r.contribMonthly, label: 'Your contribution' }
    ];
    var seen = {}; var rows = [];
    points.forEach(function (p) {
      var key = Math.round(p.c * 100);
      if (seen[key]) return; seen[key] = 1;
      var x = M.computeIchra({ year: s.year, income: s.income, size: s.size, region: s.region, lcsp: s.lcsp, mode: 'dollar', contrib: p.c, slcsp: s.slcsp, hourly: s.hourly, ftEmployees: s.ftEmployees, ptcCount: s.ptcCount });
      rows.push({ c: p.c, label: p.label, x: x });
    });
    rows.sort(function (a, b) { return a.c - b.c; });
    $('iScenBody').innerHTML = rows.map(function (row) {
      var x = row.x;
      var cur = Math.abs(row.c - r.contribMonthly) < 0.5;
      return '<tr' + (cur ? ' class="hl"' : '') + '>' +
        '<td data-label="Contribution">' + money2(row.c) + '/mo' + (cur ? ' <span class="pill ok">current</span>' : '') + '<span class="sub">' + esc(row.label) + '</span></td>' +
        '<td data-label="Employee share" class="num">' + money2(x.requiredMonthly) + '</td>' +
        '<td data-label="Share of income" class="num">' + (x.sharePct === null ? '—' : pct(x.sharePct, 2)) + '</td>' +
        '<td data-label="Limit" class="num">' + money2(x.maxAffMonthly) + '</td>' +
        '<td data-label="Affordable">' + (x.affordable ? 'Yes' : 'No') + '</td>' +
        '<td data-label="PTC if declined" class="num">' + (x.ptc > 0 ? money(x.ptc) : '—') + '</td>' +
        '</tr>';
    }).join('');

    /* checks */
    var checks = [];
    checks.push(r.affordable
      ? { lvl: 'clear', txt: 'Affordable: ' + money2(r.requiredMonthly) + '/mo is ' + money2(r.headroomMonthly) + ' below the ' + money2(r.maxAffMonthly) + '/mo limit (' + pct(r.affordPct, 2) + ' of household income).' }
      : { lvl: 'warn', txt: 'Not affordable: the employee share is ' + money2(Math.abs(r.headroomMonthly)) + '/mo above the limit. Add ' + money2(r.contribShortfall) + '/mo (' + money(r.contribShortfall * 12) + '/yr) to reach ' + money2(r.minContrib) + '/mo.' });
    if (r.ptc > 0) checks.push({ lvl: 'info', txt: 'Because the offer is unaffordable, the employee may waive the ICHRA and claim an estimated ' + money(r.ptc) + ' PTC at ' + Math.round(r.fplRatio * 100) + '% FPL. Above 400% FPL (' + money(r.fpl400) + ') the credit is $0 under the restored cliff.' });
    if (!r.affordable && r.ptc === 0) checks.push({ lvl: 'info', txt: r.ptcNote });
    if (r.affordable && r.contribSurplus > 0.005) checks.push({ lvl: 'info', txt: 'Room to trim: the employer could lower the contribution by ' + money2(r.contribSurplus) + '/mo to ' + money2(r.minContrib) + ' and the offer would still pass the test.' });
    if (r.affordable) checks.push({ lvl: 'info', txt: 'An affordable ICHRA blocks the premium tax credit for the employee and their household even if they decline it.' });
    if (r.contribMonthly > r.lcsp && r.lcsp > 0) checks.push({ lvl: 'info', txt: 'The contribution exceeds the self-only lowest-cost Silver premium; the excess can still reimburse other §213(d) medical costs, and the employee\'s required contribution is $0.' });
    if (r.size > 1) checks.push({ lvl: 'info', txt: 'The affordability test always uses self-only coverage, even when the employee buys a family plan.' });
    if (r.ftEmployees < 50) checks.push({ lvl: 'info', txt: r.ftEmployees + ' full-time employees: below the 50-employee ALE threshold, so §4980H does not apply (the PTC opt-out test still does).' });
    if (!r.affordable && r.ptcCount > 0 && r.esrpExposure > 0) checks.push({ lvl: 'warn', txt: 'Each full-time employee who claims a PTC can trigger ' + money(r.esrpB) + ' a year under §4980H(b), capped at ' + money(r.esrpCap) + ' (' + r.ftEmployees + ' − 30 × ' + money(r.esrpA) + ').' });
    if (s.year === 2027) checks.push({ lvl: 'info', txt: 'The 10.22% percentage applies to plan years that begin in 2027. A plan year that started in 2026 keeps 9.96% until it renews.' });
    checks.push({ lvl: 'info', txt: 'New ICHRA notice: give eligible employees a written notice at least 90 days before the plan year begins (by October 3 for a January 1 plan year); new hires at eligibility.' });
    $('iChecks').innerHTML = checks.map(function (c) {
      return '<li class="' + c.lvl + '"><span class="ic">' + (c.lvl === 'clear' ? '✓' : c.lvl === 'warn' ? '!' : 'i') + '</span><span class="who">' + (c.lvl === 'clear' ? 'Clear' : c.lvl === 'warn' ? 'Check' : 'Note') + '</span><span>' + esc(c.txt) + '</span></li>';
    }).join('');

    window.__ichra = r;
    return r;
  }

  function stat(k, v, s, cls) {
    return '<div class="stat ' + (cls || '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div><div class="s">' + esc(s) + '</div></div>';
  }

  /* ───────────── DCFSA ───────────── */
  var DCFSA_DEFAULT = { dYear: '2026', dFiling: 'mfj', dYourWages: '110000', dSpouseWages: '70000', dOther: '0', dPersons: '2', dExpenses: '14400', dPlanCap: '7500', dElect: '5000', dSpouseElect: '0', dState: '5', dPeriods: '26' };
  var DCFSA_SAMPLE = { dYear: '2026', dFiling: 'single', dYourWages: '70000', dSpouseWages: '0', dOther: '0', dPersons: '1', dExpenses: '6000', dPlanCap: '7500', dElect: '0', dSpouseElect: '0', dState: '0', dPeriods: '24' };

  function readDcfsa() {
    return {
      year: parseInt(vals('dYear'), 10) === 2027 ? 2027 : 2026,
      filing: vals('dFiling') || 'single',
      yourWages: Math.max(0, n('dYourWages')),
      spouseWages: Math.max(0, n('dSpouseWages')),
      otherIncome: Math.max(0, n('dOther')),
      persons: parseInt(vals('dPersons'), 10) >= 2 ? 2 : 1,
      expenses: Math.max(0, n('dExpenses')),
      planCap: Math.max(0, n('dPlanCap')),
      yourElection: Math.max(0, n('dElect')),
      spouseElection: Math.max(0, n('dSpouseElect')),
      stateRate: Math.max(0, n('dState')),
      payPeriods: Math.max(1, Math.round(n('dPeriods')) || 26)
    };
  }

  function renderDcfsa() {
    var s = readDcfsa();
    var r = M.computeDcfsa(s);
    var D = r.data;
    var yr = r.year;

    /* spouse fields enabled only for MFJ */
    var mfj = r.filing === 'mfj';
    if ($('dSpouseWages')) $('dSpouseWages').disabled = !mfj;
    if ($('dSpouseElect')) $('dSpouseElect').disabled = !mfj;

    var note = $('dYearNote');
    if (note) note.innerHTML = '<strong>' + yr + ' tax year:</strong> DCFSA limit ' + money(D.dcfsa.limit) + ' per household (' + money(D.dcfsa.mfs) + ' MFS) · standard deduction ' +
      money(D.stdDed[r.filing]) + ' · Social Security wage base ' + money(D.ssWageBase) + ' · child care credit rate ' + pct(r.cdccRateBase, 0) + ' at your baseline AGI.';

    var v = $('dVerdict'), vtag = $('dVerdictTag'), vbig = $('dVerdictBig'), vsub = $('dVerdictSub');
    var bestTotal = r.bestHouseholdElection;
    var noGain = r.best.savings <= 0.005;
    if (!noGain) {
      v.className = 'verdict ok';
      vtag.textContent = 'Recommended election';
      vbig.textContent = 'Elect ' + money(bestTotal) + ': about ' + money(r.best.savings) + ' less tax than skipping the DCFSA';
      vsub.textContent = 'Year ' + yr + ', ' + filingLabel(r.filing) + ': ' + money(r.best.E) + ' comes out of pay before federal income tax, Social Security, Medicare' +
        (r.stateRate > 0 ? ' and ' + r.stateRate + '% state tax' : '') + '. The child care credit this displaces (' + money(r.best.breakdown.creditLost) + ') is already subtracted. ' +
        'Set aside ' + money2(r.bestPerPaycheck) + ' per paycheck over ' + r.payPeriods + ' periods.';
    } else {
      v.className = 'verdict bad';
      vtag.textContent = 'Skip the DCFSA';
      vbig.textContent = 'Elect $0: the child and dependent care credit saves more at this income';
      vsub.textContent = 'Baseline credit: ' + pct(r.base.rate, 0) + ' × ' + money(r.base.creditBase) + ' = ' + money(r.base.credit) + '.' +
        ' Your entered election of ' + money(r.totalElection) + (r.current.savings < 0 ? ' would cost ' + money(Math.abs(r.current.savings)) + ' more in tax.' : ' gives ' + money(r.current.savings) + '.');
    }

    $('dStats').innerHTML =
      stat('Recommended election', money(r.bestYourElection), 'your election' + (r.spouseElection > 0 ? ' + ' + money(r.spouseElection) + ' spouse' : '') + ' · household ' + money(bestTotal), 'acc') +
      stat('Net saving vs no DCFSA', money(r.best.savings), 'per year, after the credit given up', r.best.savings > 0 ? 'pos' : 'warn') +
      stat('Net saving per $1', r.best.E > 0 ? pct(r.best.effectiveRate, 1) : '—', 'after the credit given up', '') +
      stat('Per paycheck', money2(r.bestPerPaycheck), money(r.bestYourElection) + ' ÷ ' + r.payPeriods + ' pay periods', '');

    /* side-by-side comparison */
    function row(label, sc, cls) {
      var isBest = cls === 'best';
      var sav = r.base.net - sc.net;
      return '<tr' + (isBest ? ' class="hl"' : '') + '>' +
        '<td data-label="Scenario">' + label + '</td>' +
        '<td data-label="Election" class="num">' + money(sc.election) + '</td>' +
        '<td data-label="Excluded" class="num">' + money(sc.E) + '</td>' +
        '<td data-label="Federal tax" class="num">' + money(sc.fedTax) + '</td>' +
        '<td data-label="Care credit" class="num">' + money(sc.credit) + '<span class="sub">' + pct(sc.rate, 0) + ' × ' + money(sc.creditBase) + '</span></td>' +
        '<td data-label="FICA + state" class="num">' + money(sc.fica + sc.state) + '</td>' +
        '<td data-label="Net tax cost" class="num strong">' + money(sc.net) + '</td>' +
        '<td data-label="Saving" class="num">' + (Math.abs(sav) < 0.005 ? '—' : signedMoney(sav)) + '</td>' +
        '</tr>';
    }
    $('dCompareBody').innerHTML =
      row('No DCFSA', r.base, 'base') +
      row('Your election', r.current, 'cur') +
      row('Recommended', r.best, 'best');

    /* limit stack */
    var stack = [
      ['Statutory household limit', r.statCap, r.filing === 'mfs' ? 'MFS: $3,750 under IRC §129(a)(2)' : 'IRC §129(a)(2) after the OBBBA: $7,500, not indexed'],
      ['Employer plan cap', r.planCap, r.planCap < r.statCap ? 'Your plan allows less than the statutory maximum' : 'Plan amended to the full $7,500'],
      ['Qualifying care expenses', r.expenses, 'Only care that lets you (and your spouse) work'],
      ['Earned income limit', r.earnedLimit, r.married ? 'Lower of your and your spouse\'s earned income' : 'Your earned income'],
      ['Maximum exclusion', r.maxExclusion, 'Smallest of the four ceilings above'],
      ['Your election (household total)', r.totalElection, 'You ' + money(r.yourElection) + (r.married ? ' + spouse ' + money(r.spouseElection) : '')],
      ['Allowed exclusion', r.allowedExclusion, 'What actually comes out pre-tax'],
      ['Excess election', r.excessElection, r.excessElection > 0 ? 'Above the allowed exclusion' : 'None']
    ];
    $('dLimitBody').innerHTML = stack.map(function (x, i) {
      var isEx = i === 7 && x[1] > 0;
      return '<tr' + (isEx ? ' class="hl"' : '') + '><td>' + esc(x[0]) + '</td><td class="num">' + money(x[1]) + '</td><td class="wrapcell dim small">' + esc(x[2]) + '</td></tr>';
    }).join('');

    /* scenario table */
    $('dTableBody').innerHTML = r.table.map(function (t) {
      var isCur = Math.abs(t.election - r.totalElection) < 0.5;
      return '<tr' + (t.recommended ? ' class="hl"' : '') + '>' +
        '<td data-label="Election">' + money(t.election) + (t.recommended ? ' <span class="pill ok">best</span>' : '') + (isCur && !t.recommended ? ' <span class="pill off">yours</span>' : '') + '</td>' +
        '<td data-label="Excluded" class="num">' + money(t.exclusion) + '</td>' +
        '<td data-label="Care credit" class="num">' + money(t.credit) + '<span class="sub">' + pct(t.creditRate, 0) + '</span></td>' +
        '<td data-label="Net tax cost" class="num">' + money(t.net) + '</td>' +
        '<td data-label="Saving" class="num">' + (t.savings > 0.005 ? signedMoney(t.savings) : '—') + '</td>' +
        '<td data-label="Per excluded $" class="num">' + (t.effectiveRate !== 0 ? pct(t.effectiveRate, 1) : '—') + '</td>' +
        '</tr>';
    }).join('');

    /* checks */
    var checks = [];
    if (r.overStatCap > 0) checks.push({ lvl: 'warn', txt: 'Household elections total ' + money(r.totalElection) + ', ' + money(r.overStatCap) + ' over the ' + money(r.statCap) + ' limit. The excess is taxable wages — Form 2441/Part III picks it up, or lower one election.' });
    if (r.excessElection > 0 && r.overStatCap === 0) checks.push({ lvl: 'warn', txt: 'You elected ' + money(r.totalElection) + ' but only ' + money(r.allowedExclusion) + ' can be excluded; ' + money(r.excessElection) + ' would be forfeited (expenses, plan cap or earned income limit).' });
    if (r.married && r.spouseWages === 0) checks.push({ lvl: 'warn', txt: 'Your spouse has no earned income, so the earned-income limit is $0: no DCFSA exclusion and no credit (unless the spouse is a full-time student or disabled, where earned income is deemed at $250 a month, $500 with two or more qualifying persons).' });
    if (r.current.savings < -0.005) checks.push({ lvl: 'warn', txt: 'Your current election of ' + money(r.totalElection) + ' costs ' + money(Math.abs(r.current.savings)) + ' more in tax than skipping the DCFSA. The recommended election is ' + money(bestTotal) + '.' });
    else if (Math.abs(r.totalElection - bestTotal) >= 0.5 && r.bestHouseholdElection > 0) checks.push({ lvl: 'info', txt: 'The optimizer suggests ' + money(bestTotal) + ' household total instead of ' + money(r.totalElection) + ' (about ' + money(r.best.savings - r.current.savings) + ' more saving).' });
    if (noGain) checks.push({ lvl: 'warn', txt: 'At this AGI the credit (' + pct(r.base.rate, 0) + ' × up to ' + money(r.cdccDollarLimit) + ' = ' + money(r.base.credit) + ') beats the DCFSA. Electing $0 keeps it.' });
    if (r.best.savings > 0.005) checks.push({ lvl: 'clear', txt: 'Recommended: elect ' + money(bestTotal) + ' — exclusion of ' + money(r.best.E) + ' saves ' + money(r.best.breakdown.fedSaved) + ' federal, ' + money(r.best.breakdown.ficaSaved) + ' FICA' + (r.stateRate > 0 ? ', ' + money(r.best.breakdown.stateSaved) + ' state' : '') + ', and gives up ' + money(r.best.breakdown.creditLost) + ' of care credit.' });
    if (r.ccdRateBase === null) { /* noop */ }
    if (r.mfsNoCredit) checks.push({ lvl: 'info', txt: 'Married filing separately: the child and dependent care credit is generally not allowed (IRC §21(e)(2); Form 2441 box A covers the living-apart exception), so it is counted as $0 here and the DCFSA is compared with no credit.' });
    else if (r.base.rate > 0 && r.cdccDollarLimit > 0) checks.push({ lvl: 'info', txt: 'Child and dependent care credit: ' + pct(r.base.rate, 0) + ' of up to ' + money(r.cdccDollarLimit) + ' for ' + (r.persons >= 2 ? 'two or more qualifying persons' : 'one qualifying person') + ' at a ' + money(r.base.agi) + ' AGI. The dollar limit drops by every dollar excluded through the DCFSA (Form 2441 lines 27–31), so an election of ' + money(r.cdccDollarLimit) + ' or more zeroes the credit.' });
    if (r.yourWages > r.hceThreshold || r.spouseWages > r.hceThreshold) checks.push({ lvl: 'info', txt: 'Pay above the highly compensated employee threshold (' + money(r.hceThreshold) + ' for ' + yr + '): the DCFSA must pass the 55% average benefits test, and the employer can limit HCE elections. A failed test returns the excess as taxable income.' });
    if (Math.max(r.yourWages, r.spouseWages) > r.ssWageBase) checks.push({ lvl: 'info', txt: 'A wage earner above the ' + money(r.ssWageBase) + ' Social Security wage base: the exclusion saves 1.45% Medicare (plus 0.9% additional Medicare above $200k/$250k), not 6.2% Social Security.' });
    if (r.stateRate === 0) checks.push({ lvl: 'info', txt: 'State income tax is set to 0% — enter your state\'s marginal rate to include it. Most states follow the federal exclusion; a few do not.' });
    checks.push({ lvl: 'info', txt: 'Use-it-or-lose-it: a DCFSA has no carryover. If the plan adopted a grace period, 2026 money can pay expenses incurred through March 15, 2027; care must be provided before you are reimbursed.' });
    $('dChecks').innerHTML = checks.map(function (c) {
      return '<li class="' + c.lvl + '"><span class="ic">' + (c.lvl === 'clear' ? '✓' : c.lvl === 'warn' ? '!' : 'i') + '</span><span class="who">' + (c.lvl === 'clear' ? 'Clear' : c.lvl === 'warn' ? 'Check' : 'Note') + '</span><span>' + esc(c.txt) + '</span></li>';
    }).join('');

    window.__dcfsa = r;
    return r;
  }

  function filingLabel(f) {
    return f === 'mfj' ? 'married filing jointly' : f === 'mfs' ? 'married filing separately' : f === 'hoh' ? 'head of household' : 'single';
  }

  /* ───────────── shared bits ───────────── */
  function updateShareSummary() {
    var i = window.__ichra, d = window.__dcfsa;
    var el = $('shareSummary');
    if (!el || !i || !d) return;
    el.textContent = 'ICHRA ' + i.year + ': employee share ' + money2(i.requiredMonthly) + '/mo — ' + (i.affordable ? 'affordable' : 'NOT affordable') +
      (i.ptc > 0 ? ' (PTC est. ' + money(i.ptc) + ')' : '') + ' · DCFSA ' + d.year + ': elect ' + money(d.bestHouseholdElection) + ' — net saving ' + money(d.best.savings);
  }

  function updateSbar() {
    var i = window.__ichra, d = window.__dcfsa;
    var k = $('sbarK'), v = $('sbarV'), t = $('sbarT');
    if (!k || !v || !t) return;
    if (activeTab === 'dcfsa' && d) {
      k.textContent = 'DCFSA — elect';
      v.textContent = money(d.bestHouseholdElection) + '/yr';
      t.textContent = d.best.savings > 0.005
        ? 'Net saving ' + money(d.best.savings) + ' · ' + money2(d.bestPerPaycheck) + '/check'
        : 'Skip the DCFSA — credit saves ' + money(d.base.credit);
    } else if (i) {
      k.textContent = 'ICHRA — employee share';
      v.textContent = money2(i.requiredMonthly) + '/mo';
      t.textContent = i.affordable
        ? 'Affordable · limit ' + money2(i.maxAffMonthly)
        : 'Over the limit by ' + money2(Math.abs(i.headroomMonthly)) + ' · need ' + money2(i.minContrib);
    }
  }

  function setTab(tab) {
    activeTab = tab;
    var t1 = $('tabIchra'), t2 = $('tabDcfsa'), p1 = $('panelIchra'), p2 = $('panelDcfsa');
    if (!t1 || !t2 || !p1 || !p2) return;
    var isI = tab === 'ichra';
    t1.setAttribute('aria-selected', isI ? 'true' : 'false');
    t2.setAttribute('aria-selected', isI ? 'false' : 'true');
    t1.tabIndex = isI ? 0 : -1; t2.tabIndex = isI ? -1 : 0;
    p1.hidden = !isI; p2.hidden = isI;
    updateSbar();
  }

  function applyValues(obj) {
    Object.keys(obj).forEach(function (id) { var el = $(id); if (el) el.value = obj[id]; });
    renderAll();
  }

  function renderAll() {
    try { renderIchra(); } catch (e) { if (window.console) console.error('ICHRA render', e); }
    try { renderDcfsa(); } catch (e) { if (window.console) console.error('DCFSA render', e); }
    updateShareSummary();
    updateSbar();
  }

  var lastMode = null;
  function onModeChange() {
    var mode = vals('iMode') === 'percent' ? 'percent' : 'dollar';
    var lcsp = Math.max(0, n('iLcsp'));
    var cur = Math.max(0, n('iContrib'));
    var el = $('iContrib'), lab = $('iContribLabel');
    if (lastMode && lastMode !== mode) {
      if (el && lcsp > 0) {
        el.value = mode === 'percent' ? String(Math.round(cur / lcsp * 10000) / 100) : String(Math.round(lcsp * cur / 100 * 100) / 100);
      }
    }
    lastMode = mode;
    if (lab) lab.innerHTML = mode === 'percent' ? 'Employer ICHRA contribution <span class="dim">(% of lowest-cost Silver)</span>' : 'Employer ICHRA contribution <span class="dim">($ per month)</span>';
    renderAll();
  }

  function wire() {
    var iIds = ['iYear', 'iIncome', 'iSize', 'iRegion', 'iLcsp', 'iMode', 'iContrib', 'iSlcsp', 'iHourly', 'iFt', 'iPtc'];
    iIds.forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('input', renderAll);
      el.addEventListener('change', renderAll);
    });
    var dIds = ['dYear', 'dFiling', 'dYourWages', 'dSpouseWages', 'dOther', 'dPersons', 'dExpenses', 'dPlanCap', 'dElect', 'dSpouseElect', 'dState', 'dPeriods'];
    dIds.forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener('input', renderAll);
      el.addEventListener('change', renderAll);
    });
    if ($('iMode')) {
      $('iMode').addEventListener('change', onModeChange);
      $('iMode').addEventListener('input', onModeChange);
      lastMode = vals('iMode') === 'percent' ? 'percent' : 'dollar';
      var lab = $('iContribLabel');
      if (lab) lab.innerHTML = lastMode === 'percent' ? 'Employer ICHRA contribution <span class="dim">(% of lowest-cost Silver)</span>' : 'Employer ICHRA contribution <span class="dim">($ per month)</span>';
    }
    if ($('iSample')) $('iSample').addEventListener('click', function () { applyValues(ICHRA_SAMPLE); setTab('ichra'); });
    if ($('iReset')) $('iReset').addEventListener('click', function () { applyValues(ICHRA_DEFAULT); });
    if ($('dSample')) $('dSample').addEventListener('click', function () { applyValues(DCFSA_SAMPLE); setTab('dcfsa'); });
    if ($('dReset')) $('dReset').addEventListener('click', function () { applyValues(DCFSA_DEFAULT); });
    if ($('tabIchra')) $('tabIchra').addEventListener('click', function () { setTab('ichra'); });
    if ($('tabDcfsa')) $('tabDcfsa').addEventListener('click', function () { setTab('dcfsa'); });
    /* arrow keys move between the two tabs (the inactive one has tabindex=-1) */
    ['tabIchra', 'tabDcfsa'].forEach(function (id, i, ids) {
      var t = $(id); if (!t) return;
      t.addEventListener('keydown', function (ev) {
        var k = ev.key, j = (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'ArrowDown' || k === 'ArrowUp') ? 1 - i : k === 'Home' ? 0 : k === 'End' ? 1 : -1;
        if (j < 0 || !$(ids[j])) return;
        ev.preventDefault(); setTab(j === 0 ? 'ichra' : 'dcfsa'); $(ids[j]).focus();
      });
    });
    /* in-page links to a section inside the hidden panel open that panel first */
    Array.prototype.forEach.call(document.querySelectorAll('a[href="#dcfsa"],a[href="#dcfsa-results"],a[href="#ichra"],a[href="#ichra-results"]'), function (a) {
      a.addEventListener('click', function () { setTab(a.getAttribute('href').indexOf('dcfsa') >= 0 ? 'dcfsa' : 'ichra'); });
    });
    window.addEventListener('hashchange', followHash);
    if ($('sbar')) $('sbar').addEventListener('click', function () {
      var target = activeTab === 'dcfsa' ? $('dVerdict') : $('iVerdict');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function followHash() {
    var h = (location.hash || '').toLowerCase();
    var tab = (h === '#dcfsa' || h === '#dcfsa-results') ? 'dcfsa' : (h === '#ichra' || h === '#ichra-results') ? 'ichra' : null;
    if (!tab) return;
    setTab(tab);
    var el = document.getElementById(h.slice(1));
    if (el && el.scrollIntoView) el.scrollIntoView();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { wire(); renderAll(); followHash(); });
  else { wire(); renderAll(); followHash(); }

  /* looda-ux applies # state on load and fires input events; re-render once more after it settles */
  window.addEventListener('load', function () { setTimeout(renderAll, 120); });
  window.ICHRA_APP = { renderAll: renderAll, setTab: setTab, readIchra: readIchra, readDcfsa: readDcfsa };
})();
