const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 10000;
const MAX_FOTOS = 20;
const PASTA_CAPTURAS = path.join(__dirname, 'capturas');

if (!fs.existsSync(PASTA_CAPTURAS)) {
  fs.mkdirSync(PASTA_CAPTURAS, { recursive: true });
}

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const historicoFotos = [];

app.post('/api/dados', (req, res) => {
  const {
    event,
    latitude,
    longitude,
    precisaoMetros,
    timestamp,
    horario,
    photoBase64
  } = req.body || {};

  const dataHora = timestamp || horario || new Date().toISOString();

  if (typeof latitude === 'number' && typeof longitude === 'number') {
    console.log('📍 Localização recebida:');
    console.log('Latitude:', latitude);
    console.log('Longitude:', longitude);
    if (precisaoMetros !== undefined) {
      console.log('Precisão (m):', precisaoMetros);
    }
    console.log('Horário:', dataHora);
  } else if (typeof photoBase64 === 'string' && photoBase64.includes('base64,')) {
    const base64Limpo = photoBase64.split('base64,')[1];
    const buffer = Buffer.from(base64Limpo, 'base64');

    const nomeSeguro = dataHora.replace(/[:.]/g, '-');
    const nomeArquivo = `foto-${nomeSeguro}.jpg`;
    const caminhoArquivo = path.join(PASTA_CAPTURAS, nomeArquivo);

    try {
      fs.writeFileSync(caminhoArquivo, buffer);
    } catch (err) {
      console.error('Erro ao gravar ficheiro em disco:', err.message);
    }

    historicoFotos.unshift({
      buffer,
      arquivo: nomeArquivo,
      horario: dataHora,
      evento: event || 'foto_capturada'
    });

    if (historicoFotos.length > MAX_FOTOS) {
      historicoFotos.pop();
    }

    console.log('📸 Foto recebida com sucesso!');
    console.log('Ficheiro:', nomeArquivo);
    console.log('Horário:', dataHora);
    console.log('Total na sessão:', historicoFotos.length);
    console.log('👉 Galeria: /fotos | Última: /ultima-foto.jpg');
  } else {
    console.log('🖱️ Evento registado:', event || 'acesso', '| Horário:', dataHora);
  }

  res.sendStatus(200);
});

app.get('/ultima-foto.jpg', (req, res) => {
  if (historicoFotos.length === 0) {
    return res.status(404).send('Nenhuma foto capturada ainda.');
  }
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.send(historicoFotos[0].buffer);
});

app.get('/foto/:index', (req, res) => {
  const idx = Number(req.params.index);
  if (!Number.isInteger(idx) || idx < 0 || idx >= historicoFotos.length) {
    return res.status(404).send('Foto não encontrada.');
  }
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.send(historicoFotos[idx].buffer);
});

app.get('/fotos', (req, res) => {
  if (historicoFotos.length === 0) {
    return res.send('<p>Nenhuma foto capturada ainda nesta sessão.</p>');
  }

  const itens = historicoFotos
    .map((item, idx) => `
      <div style="margin-bottom:24px;border-bottom:1px solid #ccc;padding-bottom:16px;">
        <p><strong>#${idx + 1}</strong> — Horário: ${item.horario} — Ficheiro: ${item.arquivo} — Evento: ${item.evento}</p>
        <img src="/foto/${idx}" alt="Captura ${idx + 1}" style="max-width:420px;display:block;border-radius:6px;" />
      </div>
    `)
    .join('');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`
    <!doctype html>
    <html lang="pt">
    <head><meta charset="utf-8"><title>Capturas da Sessão</title></head>
    <body style="font-family:sans-serif;padding:20px;">
      <h2>Capturas recebidas (${historicoFotos.length}/${MAX_FOTOS})</h2>
      ${itens}
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`Servidor a correr na porta ${PORT}`);
});
