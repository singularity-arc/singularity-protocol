const form = document.querySelector('#committee');
const canvas = document.querySelector('#topology');
const context = canvas.getContext('2d');
const result = document.querySelector('#quorum');
let summary = {};
function draw() {
  const size = Number(form.elements.size.value);
  if (!Number.isInteger(size) || size < 1 || size > 128) return;
  const unavailable = Math.min(size, Math.max(0, Math.trunc(Number(form.elements.offline.value))));
  form.elements.offline.max = size;
  form.elements.approvals.max = size - unavailable;
  const votes = Number(form.elements.approvals.value);
  const needed = Math.floor(size * 2 / 3) + 1;
  summary = {size, unavailable, votes, needed};
  result.textContent = `${votes >= needed ? 'Quorum reached' : 'Below quorum'} · ${votes} approvals · ${needed} required · ${unavailable} unavailable`;
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let ring = 1; ring <= 4; ring++) {
    context.beginPath();
    context.ellipse(380, 165, ring * 77, ring * 35, 0, 0, 2 * Math.PI);
    context.strokeStyle = '#454967';
    context.stroke();
  }
  for (let i = 0; i < size; i++) {
    const ring = 1 + i % 4;
    const angle = i * 2.39996323;
    context.beginPath();
    context.arc(380 + ring * 77 * Math.cos(angle), 165 + ring * 35 * Math.sin(angle), 4, 0, 2 * Math.PI);
    context.fillStyle = i < votes ? '#9ebaff' : i >= size - unavailable ? '#dd8c87' : '#66677f';
    context.fill();
  }
}
form.addEventListener('input', draw);
document.querySelector('#console').addEventListener('submit', event => {
  event.preventDefault();
  const command = document.querySelector('#command').value.trim().toLowerCase();
  const {size, unavailable, votes, needed} = summary;
  const replies = {
    status: result.textContent,
    nodes: `${size} total / ${unavailable} unavailable`,
    quorum: `${votes} approvals / ${needed} required`,
    help: 'status, nodes, quorum, help'
  };
  document.querySelector('#console-result').textContent = Object.hasOwn(replies, command) ? replies[command] : 'Unknown command. Type help.';
});
draw();
