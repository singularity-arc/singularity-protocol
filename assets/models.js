const form = document.querySelector('[data-model]');
const output = document.querySelector('[data-output]');
const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2});
function render() {
  if (!form.checkValidity()) {
    output.textContent = 'Enter valid values to calculate the scenario.';
    return;
  }
  const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, Number(value)]));
  if (form.dataset.model === 'yield') {
    const {nodes, watts, util, price, power, fixed, stake, reward} = values;
    const revenue = nodes * 24 * util / 100 * price;
    const electricity = nodes * watts / 1000 * 24 * power;
    const modeledRewards = stake * reward / 100 / 365;
    output.textContent = `Daily net: $${number.format(revenue + modeledRewards - electricity - fixed)} · Revenue: $${number.format(revenue)} · Power: $${number.format(electricity)} · Modeled rewards: $${number.format(modeledRewards)}`;
    return;
  }
  const {supply, emission, fees, burn, slash, hardware} = values;
  if (burn + hardware > 100) {
    output.textContent = 'Burn and worker fee shares must total 100% or less.';
    return;
  }
  const burned = fees * burn / 100 + slash;
  const nextSupply = supply + emission - burned;
  output.textContent = nextSupply < 0 ? 'Burns exceed the units available in this scenario.' : `Ending supply: ${number.format(nextSupply)} · Burned: ${number.format(burned)} · Worker allocation: ${number.format(fees * hardware / 100)} units`;
}
form.addEventListener('input', render);
render();
