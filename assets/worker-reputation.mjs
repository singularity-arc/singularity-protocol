const workers = [
  { name: 'Ember', bid: 3, seconds: 5 },
  { name: 'Relay', bid: 5, seconds: 3 },
  { name: 'Atlas', bid: 7, seconds: 6 },
];

const policies = [
  ['bid', 'Lowest bid'],
  ['reputation', 'Reputation-weighted'],
  ['redundant', 'Redundant execution'],
];

const initialRecord = () => ({ assigned: 0, verified: 0, rejected: 0, missed: 0, recovered: 0 });
const reputation = record => (3 + record.verified + 0.5 * record.recovered) / (4 + record.assigned);

function attempt(worker, job, faultAt) {
  if (worker.name === 'Ember' && job >= faultAt) return 'Rejected';
  if (worker.name === 'Ember' && job % 6 === 0) return 'Missed deadline';
  if (worker.name === 'Relay' && job % 7 === 0) return 'Rejected';
  return 'Verified';
}

export function simulateReputation({ jobs, faultAt, checkpoints }, policy) {
  const records = Object.fromEntries(workers.map(worker => [worker.name, initialRecord()]));
  const rows = [];
  const totals = { cost: 0, verified: 0, seconds: 0, retried: 0 };
  for (let job = 1; job <= jobs; job++) {
    const score = worker => reputation(records[worker.name]) - 0.02 * worker.bid - 0.01 * worker.seconds;
    const order = [...workers].sort((a, b) => policy === 'bid' ? a.bid - b.bid : score(b) - score(a));
    const attempts = [];
    function run(worker, recover = false) {
      const outcome = attempt(worker, job, faultAt);
      const recovered = recover && outcome === 'Verified';
      const record = records[worker.name];
      record.assigned++;
      if (recovered) record.recovered++;
      else if (outcome === 'Verified') record.verified++;
      else if (outcome === 'Rejected') record.rejected++;
      else record.missed++;
      const cost = recovered ? Math.ceil(worker.bid * 0.6) : worker.bid;
      const seconds = outcome === 'Missed deadline' ? 8 : recovered ? Math.ceil(worker.seconds * 0.6) : worker.seconds;
      attempts.push({ worker: worker.name, outcome: recovered ? 'Recovered' : outcome, cost, seconds });
      return outcome;
    }

    const first = run(order[0]);
    let verified = first === 'Verified';
    let elapsed = attempts[0].seconds;
    let retried = false;
    if (policy === 'redundant') {
      const second = run(order[1]);
      elapsed = Math.max(elapsed, attempts[1].seconds);
      verified = verified && second === 'Verified';
      if (!verified) {
        retried = true;
        const third = run(order[2]);
        elapsed += attempts[2].seconds;
        verified = third === 'Verified' && (first === 'Verified' || second === 'Verified');
      }
    } else if (!verified) {
      retried = true;
      verified = run(order[1], checkpoints && first === 'Missed deadline') === 'Verified';
      elapsed += attempts[1].seconds;
    }
    const cost = attempts.reduce((sum, item) => sum + item.cost, 0);
    totals.cost += cost;
    totals.retried += Number(retried);
    if (verified) {
      totals.verified++;
      totals.seconds += elapsed;
    }
    rows.push({ job, attempts, elapsed, verified, cost, emberScore: reputation(records.Ember) });
  }
  return { totals, rows, records };
}

const lab = typeof document === 'undefined' ? null : document.getElementById('worker-reputation');
if (lab) {
  const get = name => lab.querySelector('[data-reputation="' + name + '"]');
  const form = lab.querySelector('form');
  const usd = cents => '$' + (cents / 100).toFixed(2);
  const percent = value => Math.round(value * 100) + '%';

  function tableRow(label, values) {
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }

  function render() {
    const options = { jobs: Number(form.elements.jobs.value), faultAt: Number(form.elements.fault.value),
      checkpoints: form.elements.checkpoints.checked };
    get('jobs').value = options.jobs;
    get('fault').value = options.faultAt;
    const results = new Map(policies.map(([id]) => [id, simulateReputation(options, id)]));
    get('policies').replaceChildren(...policies.map(([id, name]) => {
      const { totals } = results.get(id);
      return tableRow(name, [usd(totals.cost), totals.verified + '/' + options.jobs,
        totals.verified ? (totals.seconds / totals.verified).toFixed(1) + ' s' : '—', totals.retried]);
    }));
    const { rows, records } = results.get(form.elements.policy.value);
    get('workers').replaceChildren(...workers.map(worker => {
      const record = records[worker.name];
      return tableRow(worker.name, [usd(worker.bid), record.assigned, record.verified, record.rejected,
        record.missed, record.recovered, percent(reputation(record))]);
    }));
    const afterFault = rows.filter(row => row.job >= options.faultAt);
    const last = afterFault.findLast(row => row.attempts[0].worker === 'Ember');
    get('status').textContent = !afterFault.length ? 'The batch ends before Ember starts returning bad outputs.'
      : last ? 'After faults begin, Ember leads ' + afterFault.filter(row => row.attempts[0].worker === 'Ember').length +
        ' of ' + afterFault.length + ' jobs. Its last primary assignment is job ' + last.job + '.'
      : 'Ember receives no primary assignments after the fault starts.';
    get('trace').replaceChildren(...rows.map(row => tableRow(row.job, [
      row.attempts.map(item => item.worker + ' · ' + item.outcome).join(' / '),
      row.verified ? 'Verified' : 'Unresolved', row.elapsed + ' s', usd(row.cost), percent(row.emberScore),
    ])));
  }

  form.addEventListener('input', render);
  render();
}
