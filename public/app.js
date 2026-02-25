const quoteEl = document.getElementById('quote');
const authorEl = document.getElementById('author');
const statusEl = document.getElementById('status');
const nextBtn = document.getElementById('next');
const todayBtn = document.getElementById('today');
const deleteBtn = document.getElementById('delete');
const historyEl = document.getElementById('history');
const addForm = document.getElementById('addForm');
const textInput = document.getElementById('text');
const authorInput = document.getElementById('authorInput');
const formStatus = document.getElementById('formStatus');

let isLoading = false;
let currentQuote = null;
const HISTORY_KEY = 'citesite-history';
const HISTORY_LIMIT = 5;

function updateHistoryView() {
  const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  historyEl.innerHTML = '';
  history.forEach((item) => {
    const li = document.createElement('li');
    const author = item.author ? ` — ${item.author}` : '';
    li.textContent = `“${item.text}”${author}`;
    historyEl.appendChild(li);
  });
}

function pushHistory(entry) {
  const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  const next = [entry, ...history].slice(0, HISTORY_LIMIT);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  updateHistoryView();
}

async function loadQuote(path = '/api/quote') {
  if (isLoading) return;
  isLoading = true;
  statusEl.textContent = 'Chargement...';

  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error('Erreur réseau');
    const data = await res.json();

    quoteEl.textContent = `“${data.text}”`;
    authorEl.textContent = data.author ? `— ${data.author}` : '';
    statusEl.textContent = '';
    currentQuote = { text: data.text, author: data.author || '' };
    pushHistory({ text: data.text, author: data.author || '' });
  } catch (err) {
    statusEl.textContent = "Impossible de charger une citation.";
  } finally {
    isLoading = false;
  }
}

nextBtn.addEventListener('click', () => loadQuote('/api/quote'));
todayBtn.addEventListener('click', () => loadQuote('/api/quote/today'));
deleteBtn.addEventListener('click', async () => {
  if (!currentQuote || !currentQuote.text) return;
  const authorLabel = currentQuote.author ? ` — ${currentQuote.author}` : '';
  const ok = window.confirm(`Supprimer cette citation ?\n\n“${currentQuote.text}”${authorLabel}`);
  if (!ok) return;
  statusEl.textContent = 'Suppression...';
  try {
    const res = await fetch('/api/quotes', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentQuote)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erreur');
    }
    statusEl.textContent = 'Citation supprimée.';
    currentQuote = null;
    await loadQuote('/api/quote');
  } catch (err) {
    statusEl.textContent = "Impossible de supprimer la citation.";
  }
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formStatus.textContent = 'Enregistrement...';

  try {
    const res = await fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: textInput.value,
        author: authorInput.value
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Erreur');
    }

    textInput.value = '';
    authorInput.value = '';
    formStatus.textContent = 'Citation ajoutée.';
    await loadQuote('/api/quote');
  } catch (err) {
    formStatus.textContent = "Impossible d'ajouter la citation.";
  }
});

updateHistoryView();
loadQuote('/api/quote/today');
