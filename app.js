const page = document.querySelector('#page');
const message = document.querySelector('#status');
const topPage = 417;
const y = n => 544 - 515 * (n / topPage) ** .42;
const labels = [0, 10, 25, 50, 75, 100, 150, 200, 250, 300, 350, 417];
document.querySelector('#ticks').innerHTML = labels.map((n,i) => {
  let marks = '';
  if (i) for (let j=1; j<5; j++) {
    const v = labels[i-1] + (n-labels[i-1])*j/5;
    marks += '<path stroke="#998f80" d="M114 '+y(v)+'h9"/>';
  }
  return marks + '<g transform="translate(114 '+y(n)+')"><path stroke="currentColor" stroke-width="2" d="M0 0h21"/><text x="30" y="6">'+n+'</text></g>';
}).join('');

function draw(n) {
  document.querySelector('#level').style.transform = 'translateY('+y(n)+'px)';
  document.querySelector('#count').textContent = n+' of 417 pages';
  document.querySelector('#remaining').textContent = n===417 ? 'Finished!' :
    (417-n)+(n===416?' page':' pages')+' left';
  document.querySelector('#meter').setAttribute('aria-label','Page '+n+' of 417');
}

const reader = localStorage.latecomerReader ||= crypto.randomUUID();
const endpoint = 'https://fgomaujsdblpzxhnnqrg.supabase.co/rest/v1/thelatecomer_progress';
const headers = {apikey:'sb_publishable_JOUqLZDnfGu_yCa6k6FVDQ_AYwpr72i', 'x-reader':reader};
let revision = 0, timer, queue = Promise.resolve();
function save(n, version) {
  queue = queue.then(async () => {
    try {
      const result = await fetch(endpoint, {method:'POST', keepalive:true,
        headers:{...headers,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
        body:JSON.stringify({reader,page:n})});
      if (!result.ok) throw Error();
      if (revision===version) delete localStorage.latecomerPending;
    } catch {
      if (revision===version) message.textContent='Saved on this device. Sync pending.';
    }
  });
}
page.value = localStorage.latecomerPage || '';
draw(Number(page.value));
if (localStorage.latecomerPending) save(Number(page.value),0);
else fetch(endpoint+'?select=page',{headers}).then(r=>r.json()).then(rows=>{
  if (!revision && rows[0]) {
    localStorage.latecomerPage = page.value = rows[0].page;
    draw(rows[0].page);
  }
}).catch(()=>{});

page.oninput = () => {
  revision++;
  const n = Number(page.value);
  const valid = /^\d+$/.test(page.value) && n<=topPage;
  message.textContent = valid || !page.value ? '' : 'Enter a whole number from 0 to 417.';
  if (!valid) return;
  draw(n);
  localStorage.latecomerPage = n;
  localStorage.latecomerPending = '1';
  clearTimeout(timer);
  timer = setTimeout(()=>save(n,revision),300);
};
page.onkeydown = event => { if(event.key==='Enter') page.blur(); };
document.querySelector('a').onclick = event => {event.preventDefault(); page.focus(); page.select();};
