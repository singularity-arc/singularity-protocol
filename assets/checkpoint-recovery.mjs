const total = 100;
const interval = 20;
const secondsPerStep = 0.1;
const centsPerStep = 2;

export function recoveryPlan(failure, mismatch) {
    const latest = Math.floor(failure / interval) * interval;
    const rejected = mismatch && latest > 0;
    const checkpoint = rejected ? latest - interval : latest;
    return {
        latest, rejected, checkpoint,
        resume: total - checkpoint,
        rework: failure - checkpoint,
        restart: total,
    };
}

const lab = globalThis.document?.getElementById('checkpoint-recovery');
if (lab) {
    const failureInput = lab.querySelector('input[type="range"]');
    const mismatchInput = lab.querySelector('input[type="checkbox"]');
    const show = (key, value) => {
        lab.querySelector('[data-recovery="' + key + '"]').textContent = value;
    };
    const cost = steps => '$' + (steps * centsPerStep / 100).toFixed(2);
    const time = steps => (steps * secondsPerStep).toFixed(1) + ' s';
    function render() {
        const failure = Number(failureInput.value);
        const plan = recoveryPlan(failure, mismatchInput.checked);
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
        show('saved', `${plan.checkpoint} steps saved · ${time(plan.checkpoint)} sooner · ${cost(plan.checkpoint)} less`);
    }
    lab.addEventListener('input', render);
    render();
}
