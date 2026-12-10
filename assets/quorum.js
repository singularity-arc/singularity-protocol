const votes = document.getElementById('votes');
const verdict = document.getElementById('verdict');
const count = document.getElementById('count');
votes.addEventListener('input', () => {
  const approvals = Number(votes.value);
  verdict.textContent = approvals * 3 > 64 * 2 ? 'Quorum reached' : 'Below quorum';
  count.textContent = approvals + ' / 64 votes';
});
