const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function findBitkubUsdtThbPair(tickerJson) {
  const directKeys = ['THB_USDT', 'USDT_THB'];

  for (const key of directKeys) {
    if (tickerJson && typeof tickerJson === 'object' && tickerJson[key]) {
      return { key, pair: tickerJson[key] };
    }
  }

  if (!tickerJson || typeof tickerJson !== 'object') {
    return null;
  }

  for (const [key, value] of Object.entries(tickerJson)) {
    const upperKey = String(key).toUpperCase();
    if (upperKey.includes('USDT') && upperKey.includes('THB')) {
      return { key, pair: value };
    }
  }

  return null;
}

app.get('/api/rates', async (req, res) => {
  try {
    const rapiraResponse = await fetch('https://api.rapira.net/open/market/rates', {
      headers: { Accept: 'application/json' }
    });

    if (!rapiraResponse.ok) {
      throw new Error(`Rapira HTTP ${rapiraResponse.status}`);
    }

    const rapiraJson = await rapiraResponse.json();
    const usdtRub = rapiraJson?.data?.find((item) => item.symbol === 'USDT/RUB');

    if (!usdtRub) {
      throw new Error('Пара USDT/RUB не найдена у Rapira');
    }

    const rapiraClose = toNumber(usdtRub.close);

    if (!rapiraClose) {
      throw new Error('Не удалось прочитать цену USDT/RUB у Rapira');
    }

    const bitkubResponse = await fetch('https://api.bitkub.com/api/market/ticker', {
      headers: { Accept: 'application/json' }
    });

    if (!bitkubResponse.ok) {
      throw new Error(`Bitkub HTTP ${bitkubResponse.status}`);
    }

    const bitkubJson = await bitkubResponse.json();
    const bitkubFound = findBitkubUsdtThbPair(bitkubJson);

    if (!bitkubFound) {
      throw new Error('Пара USDT/THB не найдена у Bitkub');
    }

    const rawThb =
      toNumber(bitkubFound.pair.last) ??
      toNumber(bitkubFound.pair.lastPrice) ??
      toNumber(bitkubFound.pair.close);

    if (!rawThb) {
      throw new Error('Не удалось прочитать цену USDT/THB у Bitkub');
    }

    const minus025 = rawThb * 0.9975;
    const crossPlus3 = (rapiraClose / minus025) * 1.03;
    const costWithWithdrawalThb = crossPlus3 * 1.02;

    const partner3 = costWithWithdrawalThb * 1.09;
    const partner4 = costWithWithdrawalThb * 1.12;
    const partner5 = costWithWithdrawalThb * 1.15;

    res.json({
      rapira: {
        symbol: 'USDT/RUB',
        close: rapiraClose,
        ask: toNumber(usdtRub.askPrice),
        bid: toNumber(usdtRub.bidPrice)
      },
      bitkub: {
        symbol: bitkubFound.key,
        raw: rawThb,
        minus025
      },
      calc: {
        crossPlus3,
        costWithWithdrawalThb,
        partner3,
        partner4,
        partner5
      },
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      error: error.message || 'Ошибка получения курсов'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Open http://localhost:${PORT}`);
});
