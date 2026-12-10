const chunks = 100;
const centsPerChunk = 2;

export function missProbability(faults, sample, total = chunks) {
    if (![faults, sample, total].every(Number.isInteger) ||
        total < 1 || faults < 0 || faults > total || sample < 0 || sample > total) {
        throw new RangeError('Invalid audit size.');
    }
    if (sample > total - faults) return 0;
    let probability = 1;
    for (let i = 0; i < sample; i++) probability *= (total - faults - i) / (total - i);
    return probability;
}

function selectChunks(size) {
    const pool = Array.from({length: chunks}, (_, index) => index);
    for (let i = 0; i < size; i++) {
        const j = i + Math.floor(Math.random() * (chunks - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return new Set(pool.slice(0, size));
}

function computeChunk(index) {
    let state = index + 1;
    let sum = 0;
    for (let i = 0; i < 256; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        sum += ((state >>> 24) - 128) * (((state >>> 16) & 255) - 128);
    }
    return sum;
}

const panel = globalThis.document?.getElementById('compute-audit');
if (panel) {
    const form = panel.querySelector('form');
    const fields = form.elements;
    const status = panel.querySelector('[role="status"]');
    const grid = panel.querySelector('.audit-grid');
    const money = count => '$' + (count * centsPerChunk / 100).toFixed(2);
    const show = (name, value) => { panel.querySelector('[data-audit="' + name + '"]').textContent = value; };
    const percent = value => (value * 100).toFixed(2) + '%';

    function update() {
        const miss = missProbability(fields.faults.valueAsNumber, fields.sample.valueAsNumber);
        show('faults', fields.faults.value);
        show('sample', fields.sample.value);
        show('miss', percent(miss));
        show('detect', percent(1 - miss));
        show('cost', money(fields.sample.valueAsNumber) + ' / ' + money(chunks));
    }

    form.addEventListener('input', () => {
        update();
        status.textContent = 'Settings updated. Run the audit to compare chunk outputs.';
        show('spent', '—');
        grid.replaceChildren();
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        const faults = selectChunks(fields.faults.valueAsNumber);
        const sample = selectChunks(fields.sample.valueAsNumber);
        const outputs = Array.from({length: chunks}, (_, index) => computeChunk(index) + Number(faults.has(index)));
        const mismatches = new Set([...sample].filter(index => computeChunk(index) !== outputs[index]));
        const escalated = fields.escalate.checked && mismatches.size > 0 && sample.size < chunks;
        if (escalated) {
            for (const [index, output] of outputs.entries()) {
                if (!sample.has(index) && computeChunk(index) !== output) mismatches.add(index);
            }
        }
        show('spent', money(escalated ? chunks : sample.size));
        status.textContent = mismatches.size
            ? 'Modeled payout held. ' + mismatches.size + ' ' + (mismatches.size === 1 ? 'mismatch' : 'mismatches') +
                ' verified' + (escalated ? ' after a full replay.' : ' during sampling.')
            : 'Modeled payout eligible. The sample found no mismatches.' +
                (faults.size ? ' The simulation injected ' + faults.size + ' faults outside the sample.' : '');
        grid.replaceChildren(...outputs.map((_, index) => {
            const cell = document.createElement('li');
            const state = mismatches.has(index) ? 'mismatch' : escalated || sample.has(index) ? 'checked' : 'unchecked';
            cell.dataset.state = state;
            cell.textContent = String(index + 1);
            cell.setAttribute('aria-label', 'Chunk ' + (index + 1) + ': ' + state);
            return cell;
        }));
    });

    update();
}
