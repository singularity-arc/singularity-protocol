const money = cents => '$' + (cents / 100).toFixed(2);

export function mountDispute(panel) {
    const status = panel.querySelector('[role="status"]');
    const body = panel.querySelector('tbody');
    const evidence = panel.querySelector('[data-dispute-evidence]');
    const replay = panel.querySelector('button');
    let active;

    function showRows(run, corrected) {
        body.replaceChildren(...run.traces.map(worker => {
            const row = document.createElement('tr');
            const payout = corrected === undefined ? '—' : money(worker.output === corrected ? worker.cost : 0);
            const values = [worker.name, worker.output, money(run.payouts[worker.name]), payout];
            for (const [index, value] of values.entries()) {
                const cell = document.createElement(index === 0 ? 'th' : 'td');
                if (index === 0) cell.scope = 'row';
                cell.textContent = value;
                row.append(cell);
            }
            return row;
        }));
    }

    replay.addEventListener('click', async () => {
        const run = active;
        if (!run) return;
        replay.disabled = true;
        status.textContent = 'Replaying the disputed segment in a separate browser worker…';
        let worker;
        let timeout;
        try {
            worker = new Worker(new URL('./redundant-worker.js', import.meta.url));
            const corrected = await new Promise((resolve, reject) => {
                timeout = setTimeout(reject, 5000);
                worker.onmessage = event => resolve(event.data);
                worker.onerror = reject;
                worker.postMessage({ seed: run.seed, checkpoint: run.checkpoint, end: run.end });
            });
            if (run !== active) return;
            showRows(run, corrected);
            const matching = run.traces.filter(worker => worker.output === corrected);
            status.textContent = matching.length
                ? 'Replayed output: ' + corrected + '. Modeled payout is released to matching workers only.'
                : 'Replayed output: ' + corrected + '. No original output matched, so all modeled payouts are withheld.';
        } catch {
            if (run === active) {
                status.textContent = 'The replay worker did not complete. Try again.';
                replay.disabled = false;
            }
        } finally {
            clearTimeout(timeout);
            worker?.terminate();
        }
    });

    return {
        reset() {
            active = undefined;
            evidence.hidden = true;
            body.replaceChildren();
            status.textContent = 'Waiting for the compute run to finish…';
        },
        load(seed, traces, payouts) {
            const ordered = [...traces].sort((a, b) => a.name.localeCompare(b.name));
            const [first, second] = ordered;
            const divergence = first.checkpoints.findIndex((checkpoint, index) =>
                checkpoint.output !== second.checkpoints[index].output);
            if (divergence < 0) {
                status.textContent = 'Workers A and B agree at every checkpoint. No dispute to replay.';
                return;
            }
            const checkpoint = first.checkpoints[divergence - 1];
            const end = first.checkpoints[divergence].step;
            active = { seed, traces: ordered, payouts, checkpoint, end };
            showRows(active);
            evidence.hidden = false;
            replay.disabled = false;
            status.textContent = 'Seed ' + seed + ' · First mismatch at checkpoint ' + end +
                '. Replay starts after step ' + (checkpoint?.step ?? 0) + '.';
        },
        fail() {
            status.textContent = 'The compute run did not finish. Run it again to inspect a dispute.';
        },
    };
}
