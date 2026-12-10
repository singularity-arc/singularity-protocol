const jobCount = 100;
const auditCostCents = 2;
const workers = [
    { recentFailures:0, faultRisk:.02 },
    { recentFailures:1, faultRisk:.05 },
    { recentFailures:2, faultRisk:.09 },
    { recentFailures:4, faultRisk:.17 },
    { recentFailures:6, faultRisk:.26 },
];

function randomGenerator(seed) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
}

export function compareAuditStrategies(seed, budgetCents) {
    if (!Number.isInteger(seed) || !Number.isInteger(budgetCents) ||
        budgetCents < 0 || budgetCents > jobCount * auditCostCents) throw RangeError('Invalid simulation inputs.');
    const random = randomGenerator(seed);
    const jobs = Array.from({length:jobCount}, (_, id) => {
        const worker = workers[Math.floor(random() * workers.length)];
        return { id, value:10 + Math.floor(random() * 491), faulty:random() < worker.faultRisk,
            priorFailures:worker.recentFailures, randomOrder:random() };
    });
    const ranks = {
        random: (a,b) => a.randomOrder - b.randomOrder,
        value: (a,b) => b.value - a.value || a.randomOrder - b.randomOrder,
        history: (a,b) => b.priorFailures - a.priorFailures || a.randomOrder - b.randomOrder,
    };
    const auditCount = Math.floor(budgetCents / auditCostCents);
    const faults = jobs.filter(job => job.faulty);
    const strategies = Object.fromEntries(Object.entries(ranks).map(([key, rank]) => {
        const audited = new Set(jobs.slice().sort(rank).slice(0, auditCount).map(job => job.id));
        const missed = faults.filter(job => !audited.has(job.id));
        return [key, {
            auditCount, costCents:auditCount * auditCostCents,
            caught:faults.length - missed.length, missed:missed.length,
            faultyPayoutCents:missed.reduce((total, job) => total + job.value, 0),
        }];
    }));
    return { jobCount, faultCount:faults.length, strategies };
}

const panel = globalThis.document?.getElementById('verification-budget');
if (panel) {
    const form = panel.querySelector('form');
    const budget = form.elements.budget;
    const status = panel.querySelector('[role=status]');
    const money = cents => '$' + (cents / 100).toFixed(2);
    let seed = 4107;
    function render() {
        const cents = budget.valueAsNumber;
        panel.querySelector('output').textContent = money(cents);
        const { jobCount, faultCount, strategies } = compareAuditStrategies(seed, cents);
        status.textContent = `Workload ${seed} · ${jobCount} jobs · ${faultCount} faulty outputs. Each strategy reruns ${strategies.random.auditCount} jobs.`;
        for (const [key, result] of Object.entries(strategies)) {
            const row = panel.querySelector('[data-strategy="' + key + '"]');
            const values = [money(result.costCents), result.caught, result.missed, money(result.faultyPayoutCents)];
            row.querySelectorAll('td').forEach((cell, index) => { cell.textContent = values[index]; });
        }
    }
    budget.addEventListener('input', render);
    form.addEventListener('submit', event => {
        event.preventDefault();
        seed += 1;
        render();
    });
    render();
}
