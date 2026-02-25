const path = require('path');
const fs = require('fs');
const express = require('express');

const app = express();
const PORT = 5173;
const QUOTES_PATH = path.join(__dirname, 'data', 'quotes.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readQuotes(cb) {
  fs.readFile(QUOTES_PATH, 'utf8', (err, raw) => {
    if (err) {
      cb(err);
      return;
    }
    try {
      const quotes = JSON.parse(raw);
      if (!Array.isArray(quotes)) {
        cb(new Error('Quotes not array'));
        return;
      }
      cb(null, quotes);
    } catch (e) {
      cb(e);
    }
  });
}

function writeQuotes(quotes, cb) {
  fs.writeFile(QUOTES_PATH, JSON.stringify(quotes, null, 2), 'utf8', cb);
}

function hashString(input) {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) + input.charCodeAt(i);
    hash &= 0xffffffff;
  }
  return Math.abs(hash);
}

app.get('/api/quote', (req, res) => {
  readQuotes((err, quotes) => {
    if (err || quotes.length === 0) {
      res.status(500).json({ error: 'Aucune citation disponible.' });
      return;
    }
    const pick = quotes[Math.floor(Math.random() * quotes.length)];
    res.json(pick);
  });
});

app.get('/api/quote/today', (req, res) => {
  readQuotes((err, quotes) => {
    if (err || quotes.length === 0) {
      res.status(500).json({ error: 'Aucune citation disponible.' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const idx = hashString(today) % quotes.length;
    res.json({ ...quotes[idx], date: today });
  });
});

app.get('/api/quotes', (req, res) => {
  readQuotes((err, quotes) => {
    if (err) {
      res.status(500).json({ error: 'Impossible de lire la base de citations.' });
      return;
    }
    res.json(quotes);
  });
});

app.post('/api/quotes', (req, res) => {
  const { text, author } = req.body || {};
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Le champ text est requis.' });
    return;
  }

  const entry = { text: text.trim(), author: (author || '').toString().trim() };
  if (!entry.text) {
    res.status(400).json({ error: 'Le champ text est requis.' });
    return;
  }

  readQuotes((err, quotes) => {
    if (err) {
      res.status(500).json({ error: 'Impossible de lire la base de citations.' });
      return;
    }
    quotes.unshift(entry);
    writeQuotes(quotes, (werr) => {
      if (werr) {
        res.status(500).json({ error: 'Impossible de sauvegarder la citation.' });
        return;
      }
      res.status(201).json(entry);
    });
  });
});

app.delete('/api/quotes', (req, res) => {
  const { text, author } = req.body || {};
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Le champ text est requis.' });
    return;
  }
  const targetText = text.trim();
  const targetAuthor = (author || '').toString().trim();

  readQuotes((err, quotes) => {
    if (err) {
      res.status(500).json({ error: 'Impossible de lire la base de citations.' });
      return;
    }
    const idx = quotes.findIndex((q) => {
      const qText = (q.text || '').toString().trim();
      const qAuthor = (q.author || '').toString().trim();
      return qText === targetText && qAuthor === targetAuthor;
    });

    if (idx === -1) {
      res.status(404).json({ error: 'Citation introuvable.' });
      return;
    }

    const [removed] = quotes.splice(idx, 1);
    writeQuotes(quotes, (werr) => {
      if (werr) {
        res.status(500).json({ error: 'Impossible de sauvegarder la base.' });
        return;
      }
      res.json(removed);
    });
  });
});

app.listen(PORT, () => {
  console.log(`CiteSite en local: http://localhost:${PORT}`);
});
