const mint = 'B7hdpigsryz4oFq963EaWZXDBxcitNGJ3cj7ECn9parc';
const ticker = 'ARC';
const wallets = new Set();
const dialog = document.querySelector('#arc-wallet');
const picker = dialog.querySelector('[data-wallets]');
const status = dialog.querySelector('[data-wallet-status]');
const trigger = document.querySelector('#arc-wallet-open');
const disconnect = dialog.querySelector('[data-disconnect]');
let active;
let unsubscribe;
let generation = 0;

const register = (...entries) => entries.forEach(wallet => wallets.add(wallet));
window.addEventListener('wallet-standard:register-wallet', event => event.detail({register}));
window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', {detail: {register}}));

async function rpc(method, params) {
  const response = await fetch('https://api.mainnet-beta.solana.com', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params}),
    signal: AbortSignal.timeout(10000)
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error('Solana RPC unavailable');
  return data.result.value;
}

async function showAccount(address) {
  const request = ++generation;
  trigger.textContent = address ? address.slice(0, 4) + '…' + address.slice(-4) : 'Connect wallet';
  disconnect.hidden = !active;
  status.textContent = address ? address + ' · Checking ARC balance…' : 'Checking ARC mint…';
  try {
    const account = await rpc('getAccountInfo', [mint, {encoding: 'jsonParsed'}]);
    if (request !== generation) return;
    if (account?.data?.parsed?.type !== 'mint' || !['spl-token', 'spl-token-2022'].includes(account.data.program)) {
      status.textContent = (address ? address + ' · ' : '') + 'ARC mint pending on Solana mainnet.';
      return;
    }
    if (!address) {
      status.textContent = 'ARC mint found on Solana mainnet.';
      return;
    }
    const accounts = await rpc('getTokenAccountsByOwner', [address, {mint}, {encoding: 'jsonParsed'}]);
    if (request !== generation) return;
    const decimals = account.data.parsed.info.decimals;
    const total = accounts.reduce((sum, entry) => {
      const info = entry.account.data.parsed.info;
      return info.mint === mint && info.owner === address ? sum + BigInt(info.tokenAmount.amount) : sum;
    }, 0n);
    const scale = 10n ** BigInt(decimals);
    const fraction = decimals ? (total % scale).toString().padStart(decimals, '0').replace(/0+$/, '') : '';
    status.textContent = address + ' · ' + (total / scale).toString() + (fraction ? '.' + fraction : '') + ' ' + ticker;
  } catch {
    if (request === generation) status.textContent = (address ? address + ' · ' : '') + 'ARC data unavailable. Reopen to retry.';
  }
}

function selectWallet(wallet) {
  unsubscribe?.();
  active = wallet;
  const events = wallet.features['standard:events'];
  unsubscribe = events?.on('change', ({accounts}) => {
    if (accounts) showAccount(accounts.find(account => account.chains.includes('solana:mainnet'))?.address);
  });
}

trigger.addEventListener('click', () => {
  dialog.showModal();
  picker.replaceChildren();
  const supported = [...wallets].filter(wallet => wallet.chains.includes('solana:mainnet') && wallet.features['standard:connect']);
  if (!supported.length) picker.textContent = 'Open in a Solana wallet browser or install a Wallet Standard extension.';
  for (const wallet of supported) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = wallet.name;
    button.addEventListener('click', async () => {
      button.disabled = true;
      ++generation;
      status.textContent = 'Approve the connection in your wallet.';
      try {
        const {accounts} = await wallet.features['standard:connect'].connect();
        const account = accounts.find(entry => entry.chains.includes('solana:mainnet'));
        if (!account) throw new Error('Choose a Solana mainnet account.');
        selectWallet(wallet);
        await showAccount(account.address);
      } catch (error) {
        status.textContent = error.message || 'Wallet connection failed.';
      } finally {
        button.disabled = false;
      }
    });
    picker.append(button);
  }
  showAccount(active?.accounts.find(account => account.chains.includes('solana:mainnet'))?.address);
});

disconnect.addEventListener('click', async () => {
  const wallet = active;
  unsubscribe?.();
  active = undefined;
  await showAccount();
  try { await wallet?.features['standard:disconnect']?.disconnect(); } catch {}
});
