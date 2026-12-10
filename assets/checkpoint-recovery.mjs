const total = 100;
const secondsPerStep = 0.1;
const centsPerStep = 2;
const secondsPerSave = 0.25;
const centsPerSave = 4;

export function recoveryPlan(failure, mismatch, interval = 20) {
    const latest = Math.floor(failure / interval) * interval;
    const rejected = mismatch && latest > 0;
    const checkpoint = rejected ? latest - interval : latest;
    return {
        latest, rejected, checkpoint, saves: latest / interval,
        resume: total - checkpoint,
        rework: failure - checkpoint,
        restart: total,
    };
}

const lab = globalThis.document?.getElementById('checkpoint-recovery');
if (lab) {
    const failureInput = lab.querySelector('#recovery-failure');
    const intervalInput = lab.querySelector('#recovery-interval');
    const mismatchInput = lab.querySelector('input[type="checkbox"]');
    const show = (key, value) => {
        lab.querySelector('[data-recovery="' + key + '"]').textContent = value;
    };
    const cost = steps => '$' + (steps * centsPerStep / 100).toFixed(2);
    const time = steps => (steps * secondsPerStep).toFixed(1) + ' s';
    function render() {
        const failure = Number(failureInput.value);
        const interval = Number(intervalInput.value);
        const plan = recoveryPlan(failure, mismatchInput.checked, interval);
        show('interval', interval);
        mismatchInput.disabled = plan.latest === 0;
        lab.style.setProperty('--failure-step', failure + '%');
        lab.style.setProperty('--saved-step', plan.checkpoint + '%');
        show('failure', failure);
        show('checkpoint', plan.rejected
            ? `Step ${plan.latest} rejected · ${plan.checkpoint ? 'resume from step ' + plan.checkpoint : 'restart from step 0'}`
            : plan.checkpoint ? 'Verified checkpoint at step ' + plan.checkpoint : 'No saved checkpoint · restart from step 0');
        for (const [mode, steps, repeated] of [
            ['resume', plan.resume, plan.rework], ['restart', plan.restart, failure],
        ]) {
            show(mode + '-steps', steps);
            show(mode + '-repeat', repeated);
            show(mode + '-time', time(steps));
            show(mode + '-cost', cost(steps));
        }
        const signed = value => value < 0 ? '−' : '+';
        const netTime = plan.checkpoint * secondsPerStep - plan.saves * secondsPerSave;
        const netCost = plan.checkpoint * centsPerStep - plan.saves * centsPerSave;
        show('overhead', `${plan.saves} checkpoint saves before failure · Net savings vs. no checkpoints ${signed(netTime)}${Math.abs(netTime).toFixed(2)} s · ${signed(netCost)}$${(Math.abs(netCost) / 100).toFixed(2)}`);
        show('saved', `${plan.checkpoint} steps saved · ${time(plan.checkpoint)} sooner · ${cost(plan.checkpoint)} less`);
    }
    lab.addEventListener('input', render);
    render();
}
