// CORS-прокси для Яндекс Трекера
// Разверните этот файл на Netlify/Vercel бесплатно

const https = require('https');
const http = require('http');
const { URL } = require('url');

exports.handler = async (event, context) => {
  // CORS заголовки
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Org-ID',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Обработка preflight запросов
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    // Получаем целевой URL из параметра
    const targetUrl = event.queryStringParameters?.url;
    if (!targetUrl) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Параметр url обязателен' })
      };
    }

    // Проверяем что запрос идет только к Яндекс Трекеру
    if (!targetUrl.includes('api.tracker.yandex.net')) {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Разрешены запросы только к api.tracker.yandex.net' })
      };
    }

    // Выполняем запрос к Яндекс Трекеру
    const result = await makeRequest(targetUrl, {
      method: event.httpMethod,
      headers: {
        'Authorization': event.headers.authorization || event.headers.Authorization,
        'X-Org-ID': event.headers['x-org-id'] || event.headers['X-Org-ID'],
        'Content-Type': 'application/json'
      },
      body: event.body
    });

    return {
      statusCode: result.statusCode,
      headers,
      body: result.body
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};

function makeRequest(url, options) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const client = parsedUrl.protocol === 'https:' ? https : http;
    
    const req = client.request(url, {
      method: options.method,
      headers: options.headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: data
        });
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}
