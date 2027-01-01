const page = document.querySelector('#page');
const message = document.querySelector('#status');
const topPage = 417;
const y = n => 544 - 515 * (n / topPage);
const labels = [0, 50, 100, 150, 200, 250, 300, 350, 400, 417];
document.querySelector('#ticks').innerHTML = labels.map((n,i) => {
  let marks = '';
  if (i) for (let v=labels[i-1]+10; v<n; v+=10) {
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

const $ = selector => document.querySelector(selector);
const incoming = location.hash.slice(1);
if (/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(incoming)) {
  history.replaceState(null,'',location.pathname);
  if (incoming !== localStorage.latecomerReader &&
      (!localStorage.latecomerReader || confirm('Switch to the linked reading record? Save your current sync link first to return to this record. Records are kept separate.'))) {
    localStorage.latecomerReader = incoming;
    delete localStorage.latecomerPage;
    delete localStorage.latecomerPending;
  }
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
const notesUrl = endpoint.replace('_progress','_notes');
const feedback = $('#feedback');
const form = $('form');
let editing = null, generation = 0, lastList = '', busy = false;
async function request(url, method='GET', data) {
  const response = await fetch(url,{method,cache:'no-store',
    headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify(data)});
  if (!response.ok) throw Error();
  return response.json();
}
function resetEditor() {
  editing = null;
  form.reset();
  $('#submitNote').textContent = 'Save note';
  $('#cancel').hidden = true;
  feedback.textContent = '';
}
$('#cancel').onclick = resetEditor;
function render(rows) {
  const key = JSON.stringify(rows);
  if (lastList===key) return;
  lastList = key;
  $('#list').textContent = rows.length ? '' : 'No notes yet.';
  for (const row of rows) {
    const card = document.createElement('article');
    const title = document.createElement('strong');
    title.textContent = 'Page '+row.page;
    const body = document.createElement('p');
    body.textContent = row.note;
    const edit = document.createElement('button');
    edit.textContent = 'Edit';
    edit.onclick = () => {
      if (busy) return;
      editing = row.id;
      $('#number').value = row.page;
      $('#note').value = row.note;
      $('#submitNote').textContent = 'Update note';
      $('#cancel').hidden = false;
      form.scrollIntoView({block:'center'});
      $('#note').focus();
    };
    const remove = document.createElement('button');
    remove.textContent = 'Delete';
    remove.onclick = () => {
      if (!busy && confirm('Delete this note on all linked devices?')) changeNote(row.id,'DELETE');
    };
    card.append(title,body,edit,remove);
    $('#list').append(card);
  }
}
async function changeNote(id, method, data) {
  busy = true;
  for (const control of form.elements) control.disabled = true;
  try {
    const result = await request(notesUrl+(id?'?id=eq.'+id:''),method,data);
    if (!result.length) throw Error();
    if (method!=='DELETE' || id===editing) resetEditor();
    feedback.textContent = method==='DELETE'?'Note deleted.':'Note saved.';
    refresh();
  } catch {
    feedback.textContent = 'Change could not be confirmed. Check your connection and notes.';
  } finally {
    busy = false;
    for (const control of form.elements) control.disabled = false;
  }
}
form.onsubmit = event => {
  event.preventDefault();
  const note = $('#note').value.trim();
  if (!note) {feedback.textContent='Enter a note.';return;}
  const data = {note,page:Number($('#number').value)};
  if (!editing) Object.assign(data,{reader,id:crypto.randomUUID()});
  changeNote(editing,editing?'PATCH':'POST',data);
};
async function refresh() {
  const turn = ++generation, version = revision;
  if (document.hidden) return;
  try {
    if ($('#progress').hidden) {
      const rows = await request(notesUrl+'?select=id,page,note&order=page,created_at');
      if (turn===generation) {
        render(rows);
        if (feedback.textContent==='Unable to sync notes.') feedback.textContent='';
      }
    } else if (localStorage.latecomerPending) {
      if (document.activeElement!==page) save(Number(localStorage.latecomerPage),revision);
    } else {
      const rows = await request(endpoint+'?select=page');
      if (turn===generation && revision===version && rows.length && document.activeElement!==page) {
        localStorage.latecomerPage = page.value = rows[0].page;
        draw(rows[0].page);
        message.textContent = '';
      }
    }
  } catch {
    if (turn!==generation) return;
    if ($('#progress').hidden) feedback.textContent='Unable to sync notes.';
    else message.textContent='Unable to sync progress.';
  }
}
function navigate() {
  const notes = location.hash==='#notes';
  $('#notesMain').hidden = !notes;
  $('#progress').hidden = notes;
  $('a[aria-current]').removeAttribute('aria-current');
  $(notes?'a[href="#notes"]':'a[href="#progress"]').setAttribute('aria-current','page');
  document.title = 'The Latecomer | '+(notes?'Notes':'Progress');
  refresh();
}
window.onhashchange = navigate;
$('a[href="#progress"]').onclick = () => {
  if (!$('#progress').hidden) page.select();
};
$('#sync').onclick = () => {
  $('#link').value = location.origin+location.pathname+'#'+reader;
  $('#copy').textContent = 'Copy link';
  $('dialog').showModal();
};
$('#copy').onclick = async () => {
  $('#link').select();
  try { await navigator.clipboard.writeText($('#link').value); $('#copy').textContent='Copied'; }
  catch { $('#copy').textContent='Copy selected link manually'; }
};
$('#close').onclick = () => $('dialog').close();
window.addEventListener('storage',event=>{
  if(event.key==='latecomerReader' && event.newValue!==reader) location.reload();
});
document.addEventListener('visibilitychange',refresh);
setInterval(refresh,5000);
navigate();
