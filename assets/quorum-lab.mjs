export function evaluateQuorum({ size, disagree, offline, proven }) {
    const agree = size - disagree - offline;
    const threshold = Math.ceil(2 * size / 3);
    const tolerance = Math.floor((size - 1) / 3);
    const faults = disagree + offline;
    return { agree, threshold, tolerance, faults, shortfall: Math.max(0, threshold - agree),
        eligible: agree >= threshold, withinTolerance: faults <= tolerance, slashed: proven };
}

const lab = globalThis.document?.getElementById('quorum-lab');
if (lab) {
    const field = name => lab.querySelector('[name="' + name + '"]');
    const show = (name, value) => {
        lab.querySelector('[data-result="' + name + '"]').textContent = value;
    };
    const clamp = (name, max) => {
        const input = field(name);
        input.max = max;
        input.value = Math.min(Number(input.value), max);
        return Number(input.value);
    };
    function render(changed) {
        const size = Number(field('size').value);
        let disagree, offline;
        if (changed === 'offline') {
            offline = clamp('offline', size);
            disagree = clamp('disagree', size - offline);
        } else {
            disagree = clamp('disagree', size);
            offline = clamp('offline', size - disagree);
        }
        field('disagree').max = size;
        field('offline').max = size;
        const proven = clamp('proven', disagree);
        field('proven').disabled = disagree === 0;
        const result = evaluateQuorum({ size, disagree, offline, proven });
        for (const [key, value] of Object.entries({ size, disagree, offline, proven, agree: result.agree })) show(key, value);
        show('votes', result.agree + ' / ' + result.threshold + ' needed');
        show('margin', result.shortfall ? result.shortfall + ' more agreeing votes needed' : 'Approval threshold met');
        show('tolerance', result.faults + ' / ' + result.tolerance);
        show('guarantee', result.withinTolerance ? 'Within modeled fault bound' : 'Outside modeled fault bound');
        show('penalty', result.slashed + ' verifier' + (result.slashed === 1 ? '' : 's') + ' slashed');
        show('payout', result.eligible ? 'Eligible in this model' : 'Blocked without quorum');
        for (const [key, count] of Object.entries({ agree: result.agree, disagree, offline })) {
            lab.querySelector('[data-segment="' + key + '"]').style.flexGrow = count;
        }
    }
    lab.addEventListener('input', event => render(event.target.name));
    lab.addEventListener('click', event => {
        const preset = event.target.closest('[data-preset]')?.dataset.preset;
        if (!preset) return;
        const size = Number(field('size').value);
        const budget = size - Math.ceil(2 * size / 3);
        field('disagree').value = preset === 'edge' ? budget : 0;
        field('offline').value = preset === 'outage' ? budget + 1 : 0;
        field('proven').value = 0;
        render();
    });
    render();
}
