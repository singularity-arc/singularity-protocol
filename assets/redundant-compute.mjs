export function resolveOutputs(outputs) {
    const [a, b, c] = outputs;
    if (a === b) return a;
    return c !== undefined && (c === a || c === b) ? c : null;
}

const lab = globalThis.document?.getElementById('redundant-compute');
if (lab) {
    const form = lab.querySelector('form');
    const button = form.querySelector('button');
    const status = lab.querySelector('[role="status"]');
    const workers = [
        { name: 'A', time: 720, cost: 12 },
        { name: 'B', time: 1050, cost: 15 },
        { name: 'C', time: 830, cost: 13 },
    ];
    const scenarios = { match: [0, 0, 0], faultA: [1, 0, 0], faultB: [0, 1, 0], split: [0, 1, 2] };
    const row = (name, field) => lab.querySelector(`[data-worker="${name}"] [data-field="${field}"]`);
    const result = (name, text) => { lab.querySelector(`[data-compute-result="${name}"]`).textContent = text; };
    const money = cents => '$' + (cents / 100).toFixed(2);
    const seconds = ms => (ms / 1000).toFixed(2) + ' s';

    async function runWorker(worker, seed, drift) {
        const { name, time } = worker;
        row(name, 'state').textContent = 'Running';
        const instance = new Worker(new URL('./redundant-worker.js', import.meta.url));
        try {
            const [output] = await Promise.all([
                new Promise((resolve, reject) => {
                    const timeout = setTimeout(() => reject(Error('Worker timed out.')), 5000);
                    instance.onmessage = event => { clearTimeout(timeout); resolve(event.data); };
                    instance.onerror = () => { clearTimeout(timeout); reject(Error('Worker failed to run.')); };
                    instance.postMessage({ seed, drift });
                }),
                new Promise(resolve => setTimeout(resolve, time)),
            ]);
            row(name, 'output').textContent = String(output);
            row(name, 'state').textContent = 'Finished';
            return output;
        } catch (error) {
            row(name, 'state').textContent = 'Failed';
            throw error;
        } finally {
            instance.terminate();
        }
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const seed = form.elements.seed.valueAsNumber;
        const drifts = scenarios[form.elements.scenario.value];
        button.disabled = true;
        for (const { name } of workers) {
            row(name, 'state').textContent = name === 'C' ? 'Standby' : 'Queued';
            row(name, 'output').textContent = '—';
        }
        for (const name of ['redundant', 'overhead', 'decision']) result(name, '—');
        status.textContent = 'Workers A and B are running the same job in parallel.';
        try {
            const [a, b, c] = workers;
            const firstRuns = await Promise.allSettled([runWorker(a, seed, drifts[0]), runWorker(b, seed, drifts[1])]);
            const failure = firstRuns.find(run => run.status === 'rejected');
            if (failure) throw failure.reason;
            const outputs = firstRuns.map(run => run.value);
            let cost = a.cost + b.cost;
            let time = Math.max(a.time, b.time);
            if (outputs[0] !== outputs[1]) {
                status.textContent = 'Outputs disagree. Worker C is running the same job as a tiebreaker.';
                outputs.push(await runWorker(c, seed, drifts[2]));
                cost += c.cost;
                time += c.time;
            } else {
                row('C', 'state').textContent = 'Skipped';
            }
            const agreed = resolveOutputs(outputs);
            result('redundant', `${money(cost)} · ${seconds(time)}`);
            result('overhead', `+${money(cost - a.cost)} · +${seconds(time - a.time)}`);
            result('decision', agreed === null ? 'No majority · result withheld' : `Matching output: ${agreed}`);
            status.textContent = agreed === null ? 'All three workers returned different outputs.' : 'Two workers returned the same output.';
        } catch (error) {
            status.textContent = error.message;
        } finally {
            button.disabled = false;
        }
    });
}
