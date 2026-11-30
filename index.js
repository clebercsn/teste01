const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 10000;

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let ultimaFotoBuffer = null;
let ultimoHorarioFoto = null;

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
    ultimaFotoBuffer = Buffer.from(base64Limpo, 'base64');
    ultimoHorarioFoto = dataHora;
    console.log('📸 Foto recebida com sucesso!');
    console.log('Horário:', dataHora);
    console.log('👉 Visualizar em: /ultima-foto.jpg');
  } else {
    console.log('🖱️ Evento registado:', event || 'acesso', '| Horário:', dataHora);
  }

  res.sendStatus(200);
});

app.get('/ultima-foto.jpg', (req, res) => {
  if (!ultimaFotoBuffer) {
    return res.status(404).send('Nenhuma foto capturada ainda.');
  }
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.send(ultimaFotoBuffer);
});

app.listen(PORT, () => {
  console.log(`Servidor a correr na porta ${PORT}`);
});
