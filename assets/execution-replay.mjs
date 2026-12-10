const money = cents => '$' + (cents / 100).toFixed(2);

export function mountReplay(panel) {
    const find = name => panel.querySelector('[data-replay-' + name + ']');
    const status = find('status');
    const slider = find('slider');
    const eventList = find('events');
    const workerList = find('workers');
    const download = find('export');
    const fileInput = find('import');
    let receipt;

    function render(step) {
        slider.value = step;
        const events = receipt.events.slice(0, step + 1);
        const current = events.at(-1);
        find('event').textContent = (current.at / 1000).toFixed(2) + ' s · ' + current.detail;
        for (const [index, button] of [...eventList.children].entries()) {
            button.setAttribute('aria-current', index === step ? 'step' : 'false');
        }
        workerList.replaceChildren();
        const decision = events.find(event => event.payouts);
        for (const event of events.filter(event => event.hash)) {
            const item = document.createElement('li');
            const payout = decision ? ' · modeled payout ' + money(decision.payouts[event.worker] ?? 0) : '';
            item.textContent = 'Worker ' + event.worker + ' · output ' + event.output + payout + ' · SHA-256 ' + event.hash;
            workerList.append(item);
        }
    }

    function show(next, step) {
        receipt = next;
        slider.max = receipt.events.length - 1;
        find('details').hidden = false;
        status.textContent = 'Seed ' + receipt.seed + ' · ' + receipt.scenario;
        eventList.replaceChildren(...receipt.events.map((event, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = event.label;
            button.addEventListener('click', () => render(index));
            return button;
        }));
        download.disabled = false;
        render(step);
    }

    slider.addEventListener('input', () => render(slider.valueAsNumber));
    download.addEventListener('click', () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'singularity-execution-' + receipt.seed + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    fileInput.addEventListener('change', async () => {
        try {
            const file = fileInput.files[0];
            if (!file || file.size > 32000) throw Error();
            const imported = JSON.parse(await file.text());
            if (!validReceipt(imported)) throw Error();
            show(imported, 0);
        } catch {
            status.textContent = 'Choose a valid Singularity Execution Replay JSON receipt.';
        } finally {
            fileInput.value = '';
        }
    });
    return next => show(next, next.events.length - 1);
}

function validReceipt(receipt) {
    return receipt?.version === 1 && Number.isInteger(receipt.seed) &&
        typeof receipt.scenario === 'string' && Array.isArray(receipt.events) &&
        receipt.events.length > 0 && receipt.events.length <= 20 &&
        receipt.events.every(event => event && typeof event.label === 'string' &&
            typeof event.detail === 'string' && Number.isFinite(event.at) &&
            (!event.hash || (typeof event.hash === 'string' && /^[a-f0-9]{64}$/.test(event.hash) &&
                ['A', 'B', 'C'].includes(event.worker) && Number.isInteger(event.output))) &&
            (!event.payouts || (typeof event.payouts === 'object' &&
                Object.values(event.payouts).every(value => Number.isInteger(value) && value >= 0))));
}
