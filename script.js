
'use strict';

// HATAW PAYROLL SOLUTIONS
// Aquino Business Solutions
// Nevada Edition — 2026

const $ = id => document.getElementById(id);

const key = 'hataw2026-v1';

const money = n => n.toLocaleString('en-US', {
  style: 'currency',
  currency: 'USD'
});

const round = n =>
  Math.round((n + Number.EPSILON) * 100) / 100;

const sum = (a, k) =>
  round(a.reduce((s, r) => s + r[k], 0));

const esc = s => String(s).replace(
  /[&<>"']/g,
  c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c])
);

// DEFAULT DATABASE AND TAX SETTINGS

const fresh = () => ({
  staff: [],
  runs: [],
  settings: {
    business: 'My business',
    ui: 2.95,
    cap: 0,
    cep: .05,
    futa: .6,
    quarter: 1,
    mbt: 0
  }
});

let db = fresh();
let draft = null;

try {
  db = JSON.parse(localStorage.getItem(key)) || fresh();
} catch {
  alert(
    'Saved data could not be read. ' +
    'Restore a backup before proceeding.'
  );
}

// LOCAL DATA STORAGE

function persist(next) {

  try {
    localStorage.setItem(key, JSON.stringify(next));
    db = next;
    return true;

  } catch {
    alert(
      'Unable to save. Export a backup ' +
      'and check browser storage.'
    );

    return false;
  }

}

function formData(f) {
  return Object.fromEntries(new FormData(f));
}

function quarter(d) {
  return Math.ceil(Number(d.slice(5, 7)) / 3);
}

function invalidate() {
  draft = null;
  $('save').disabled = true;
  $('result').innerHTML = '';
}

// PAYROLL TABLE

function table(rows) {

  const headers = [
    'Employee',
    'Gross',
    'Federal withholding',
    'Social Security',
    'Medicare incl. additional',
    'Other deductions',
    'Net pay',
    'Employer FICA',
    'FUTA',
    'NV UI',
    'CEP'
  ];

  const columns = [
    'gross',
    'fit',
    'ss',
    'med',
    'ded',
    'net',
    'fica',
    'futa',
    'ui',
    'cep'
  ];

  return '<div class="scroll"><table><thead><tr>' +

    headers.map(x => `<th>${x}</th>`).join('') +

    '</tr></thead><tbody>' +

    rows.map(r =>
      '<tr><td>' + esc(r.name) + '</td>' +

      columns.map(k =>
        `<td>${money(r[k])}</td>`
      ).join('') +

      '</tr>'
    ).join('') +

    '</tbody></table></div>';

}

// RENDER DASHBOARD

function render() {

  invalidate();

  const all = db.runs.flatMap(r => r.rows);

  const gross = sum(all, 'gross');
  const net = sum(all, 'net');

  const tax = round(
    sum(all, 'fica') +
    sum(all, 'futa') +
    sum(all, 'ui') +
    sum(all, 'cep') +
    sum(db.runs, 'mbt')
  );

  $('metrics').innerHTML = [

    ['2026 gross payroll', gross],
    ['2026 net pay', net],
    ['Employer taxes tracked', tax],
    ['Gross + employer taxes', gross + tax]

  ].map(([label, value]) => `

    <div class="metric">
      <small>${label}</small>
      <strong>${money(value)}</strong>
    </div>

  `).join('');

  // EMPLOYEE LIST

  $('staff').innerHTML = db.staff.map(e => `

    <div class="entry">
      <strong>${esc(e.name)}</strong>
      · ${money(e.rate)}/hr
      · opening wages ${money(e.opening)}
    </div>

  `).join('') || '<p>No employees yet.</p>';

  // PAYROLL ENTRY FIELDS

  $('lines').innerHTML = db.staff.map(e => `

    <div class="entry" data-id="${esc(e.id)}">

      <strong>
        ${esc(e.name)} · ${money(e.rate)}/hr
      </strong>

      <div class="fields">

        <label>
          Include
          <select class="include">
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>

        ${[
          ['regular', 'Regular hours'],
          ['ot', 'Overtime hours'],
          ['salary', 'Salary instead of hourly pay ($)'],
          ['tips', 'Tips paid now ($)'],
          ['bonus', 'Bonus ($)'],
          ['fit', 'Verified federal withholding ($)'],
          ['ded', 'After-tax deductions ($)']

        ].map(([k, label]) => `

          <label>
            ${label}
            <input class="${k}"
              type="number"
              min="0"
              step=".01"
              ${k === 'fit'
                ? 'placeholder="Required for included staff"'
                : 'value="0"'}
            >
          </label>

        `).join('')}

      </div>
    </div>

  `).join('') || '<p>Add an employee first.</p>';

  // PAYROLL HISTORY

  $('records').innerHTML = db.runs
    .slice()
    .reverse()
    .map(r => `

      <article class="entry">

        <h3>
          ${esc(r.date)} ·
          ${esc(r.start)} to ${esc(r.end)}
        </h3>

        ${table(r.rows)}

        <p>
          MBT reserve: ${money(r.mbt)}
          · Net payroll: ${money(sum(r.rows, 'net'))}
        </p>

        <button data-print="${esc(r.id)}">
          Print payroll summary
        </button>

      </article>

    `).join('') || '<p>No saved payroll runs.</p>';

  // TAX SETTINGS

  for (const [k, v] of Object.entries(db.settings)) {

    if ($('settings').elements[k]) {
      $('settings').elements[k].value =
        v || (k === 'cap' ? '' : v);
    }

  }

  $('taxsummary').innerHTML = `

    <p>
      Tracked employee federal withholding:
      ${money(sum(all, 'fit'))}
      · Employee FICA:
      ${money(sum(all, 'ss') + sum(all, 'med'))}
    </p>

    <p>
      Employer FICA: ${money(sum(all, 'fica'))}
      · FUTA: ${money(sum(all, 'futa'))}
      · Nevada UI: ${money(sum(all, 'ui'))}
      · CEP: ${money(sum(all, 'cep'))}
      · MBT: ${money(sum(db.runs, 'mbt'))}
    </p>

  `;

}

// NAVIGATION

$('nav').onclick = e => {

  if (!e.target.dataset.tab) return;

  document.querySelectorAll('.panel').forEach(p => {
    p.hidden = p.id !== e.target.dataset.tab;
  });

  document.querySelectorAll('nav button').forEach(b => {
    b.classList.toggle('active', b === e.target);
  });

};

$('nav').firstElementChild.click();

// ADD EMPLOYEE

$('employeeform').onsubmit = e => {

  e.preventDefault();

  const f = formData(e.target);

  if (!f.name.trim()) return;

  const next = {
    ...db,

    staff: [
      ...db.staff,

      {
        id: crypto.randomUUID(),
        name: f.name.trim(),
        rate: +f.rate,
        opening: +f.opening
      }

    ]
  };

  if (persist(next)) {
    e.target.reset();
    render();
  }

};

// SAVE BUSINESS TAX SETTINGS

$('settings').onsubmit = e => {

  e.preventDefault();

  if (db.runs.length) {

    alert(
      'Settings are locked after the first run ' +
      'to preserve tax history. This version ' +
      'supports one fixed set of rates.'
    );

    return;
  }

  const f = formData(e.target);

  if (persist({

    ...db,

    settings: {
      business: f.business,
      ui: +f.ui,
      cap: +f.cap,
      cep: +f.cep,
      futa: +f.futa,
      quarter: +f.quarter,
      mbt: +f.mbt
    }

  })) {
    render();
  }

};

// PAYROLL CALCULATIONS

$('payform').addEventListener('input', invalidate);

$('preview').onclick = () => {

  invalidate();

  try {

    const f = $('payform');

    if (!f.reportValidity()) return;

    const { start, end, date } = formData(f);

    const s = db.settings;

    if (!s.cap) {
      throw Error(
        'Set your verified Nevada UI wage ceiling ' +
        'in Tax center first.'
      );
    }

    if (start > end || end > date) {
      throw Error('Check pay period and payment dates.');
    }

    if (db.runs.some(r =>
      r.date > date ||
      (r.start === start && r.end === end)
    )) {
      throw Error(
        'Enter payroll chronologically; ' +
        'this period may already exist.'
      );
    }

    const rows = [];

    for (const el of $('lines').children) {

      if (
        !el.dataset.id ||
        el.querySelector('.include').value === 'no'
      ) continue;

      const e = db.staff.find(
        x => x.id === el.dataset.id
      );

      const get = k => {

        const i = el.querySelector('.' + k);

        if (i.value === '' || !i.checkValidity()) {
          throw Error(
            'Complete valid amounts for ' + e.name
          );
        }

        return +i.value;

      };

      const reg = get('regular');
      const ot = get('ot');
      const salary = get('salary');
      const tips = get('tips');
      const bonus = get('bonus');
      const fit = get('fit');
      const ded = get('ded');

      if (salary && (reg || ot)) {
        throw Error(
          'Use salary OR hourly wages. Salary mode ' +
          'assumes verified overtime-exempt status.'
        );
      }

      if (bonus && ot) {
        throw Error(
          'Bonus with overtime requires a regular-rate ' +
          'adjustment not supported here.'
        );
      }

      // GROSS PAY

      const gross = round(
        salary +
        reg * e.rate +
        ot * e.rate * 1.5 +
        tips +
        bonus
      );

      if (!gross) {
        throw Error('Exclude employees with zero pay.');
      }

      // YEAR-TO-DATE TAXABLE WAGES

      const prior = e.opening + sum(

        db.runs.flatMap(r => r.rows)
          .filter(r => r.id === e.id),

        'gross'

      );

      const base = cap =>
        Math.max(0, Math.min(gross, cap - prior));

      // SOCIAL SECURITY — 2026

      const ss = round(
        base(184500) * .062
      );

      // MEDICARE

      const medBase = round(gross * .0145);

      const med = round(

        medBase +

        Math.max(
          0,
          gross - Math.max(0, 200000 - prior)
        ) * .009

      );

      // NET EMPLOYEE PAY

      const net = round(
        gross - fit - ded - ss - med
      );

      if (net < 0) {
        throw Error(
          'Deductions exceed wages for ' + e.name
        );
      }

      // EMPLOYER PAYROLL TAXES

      rows.push({

        id: e.id,
        name: e.name,
        gross,
        fit,
        ded,
        ss,
        med,
        net,

        fica: round(ss + medBase),

        futa: round(
          base(7000) * s.futa / 100
        ),

        ui: round(
          base(s.cap) * s.ui / 100
        ),

        cep: round(
          base(s.cap) * s.cep / 100
        )

      });

    }

    if (!rows.length) {
      throw Error('Include at least one employee.');
    }

    // NEVADA MODIFIED BUSINESS TAX ESTIMATE
    // GENERAL BUSINESS

    const q = quarter(date);

    const prior =

      (q === s.quarter ? s.mbt : 0) +

      db.runs
        .filter(r => quarter(r.date) === q)
        .reduce(
          (a, r) => a + sum(r.rows, 'gross'),
          0
        );

    const mbt = round(

      (
        Math.max(
          0,
          prior + sum(rows, 'gross') - 50000
        ) -

        Math.max(
          0,
          prior - 50000
        )
      ) * .0117

    );

    // PAYROLL PREVIEW

    draft = {
      id: crypto.randomUUID(),
      start,
      end,
      date,
      rows,
      mbt
    };

    $('result').innerHTML = table(rows) + `

      <p>
        <strong>
          Net payroll: ${money(sum(rows, 'net'))}
        </strong>

        · MBT reserve: ${money(mbt)}
      </p>

      <p>
        MBT reserve assumes no new health benefit
        deductions or credits.
        Verify all amounts before saving.
      </p>

    `;

    $('save').disabled = false;

  } catch (e) {

    $('result').innerHTML =
      '<p class="error">' +
      esc(e.message) +
      '</p>';

  }

};

// SAVE PAYROLL RECORD

$('payform').onsubmit = e => {

  e.preventDefault();

  if (!draft) return;

  if (!confirm(
    'Save this payroll record? ' +
    'This does not pay employees or taxes.'
  )) return;

  if (persist({

    ...db,
    runs: [...db.runs, draft]

  })) {

    render();

    alert('Payroll record saved.');

  }

};

// DOWNLOAD FUNCTION

function download(name, content, type) {

  const u = URL.createObjectURL(
    new Blob([content], { type })
  );

  const a = document.createElement('a');

  a.href = u;
  a.download = name;
  a.click();

  setTimeout(() => URL.revokeObjectURL(u), 1000);

}

// BACKUP DATABASE

$('backup').onclick = () => download(

  'hataw-backup.json',
  JSON.stringify(db, null, 2),
  'application/json'

);

// EXPORT CSV REPORT

$('csv').onclick = () => {

  const cols = [

    'date',
    'name',
    'gross',
    'fit',
    'ss',
    'med',
    'ded',
    'net',
    'fica',
    'futa',
    'ui',
    'cep',
    'mbt'

  ];

  const cell = v =>

    '"' +

    String(v ?? '')
      .replace(/^[=+\-@\t\r]/, "'$&")
      .replace(/"/g, '""') +

    '"';

  download(

    'hataw-payroll.csv',

    [
      cols.join(','),

      ...db.runs.flatMap(r =>

        r.rows.map((x, i) =>

          cols.map(k => cell(

            k === 'date'
              ? r.date

              : k === 'mbt'
                ? (i === 0 ? r.mbt : '')

                : x[k]

          )).join(',')

        )

      )

    ].join('\r\n'),

    'text/csv'

  );

};

// RESTORE BACKUP

$('restore').onchange = async e => {

  try {

    const f = e.target.files[0];

    if (!f) return;

    const n = JSON.parse(await f.text());

    if (

      !Array.isArray(n.staff) ||

      !Array.isArray(n.runs) ||

      !n.settings ||

      !n.staff.every(x =>

        typeof x.id === 'string' &&
        typeof x.name === 'string' &&
        Number.isFinite(x.rate) &&
        x.rate >= 12 &&
        Number.isFinite(x.opening) &&
        x.opening >= 0

      ) ||

      !n.runs.every(r =>

        typeof r.date === 'string' &&
        r.date.startsWith('2026-') &&
        Array.isArray(r.rows) &&
        Number.isFinite(r.mbt) &&

        r.rows.every(x =>

          typeof x.name === 'string' &&

          [
            'gross', 'fit', 'ss', 'med',
            'ded', 'net', 'fica', 'futa',
            'ui', 'cep'

          ].every(k =>

            Number.isFinite(x[k]) &&
            x[k] >= 0

          )

        )

      ) ||

      ![
        'ui', 'cap', 'cep',
        'futa', 'quarter', 'mbt'

      ].every(k =>

        Number.isFinite(n.settings[k]) &&
        n.settings[k] >= 0

      )

    ) {

      throw Error('Invalid backup');

    }

    if (

      confirm(
        'Replace all current records ' +
        'with this trusted backup?'
      ) && persist(n)

    ) {

      render();

    }

  } catch (err) {

    alert(err.message);

  } finally {

    e.target.value = '';

  }

};

// PRINT PAYROLL SUMMARY

$('records').onclick = e => {

  if (!e.target.dataset.print) return;

  const article = e.target.closest('article');

  const others = [...$('records').children]
    .filter(x => x !== article);

  others.forEach(x => x.hidden = true);

  window.print();

  others.forEach(x => x.hidden = false);

};

// INITIALIZE APPLICATION

render();
