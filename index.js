const http = require('http');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;
const TARGET_ADDR = process.env.TARGET_ADDR || '15.235.60.159:443';

// Serveur HTTP simple pour le healthcheck de Google
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Optimized Dynamic WS-to-WS Proxy is running.\n');
});

const wsOptions = {
    perMessageDeflate: false,
    maxPayload: 100 * 1024 * 1024,
    skipUTF8Validation: true
};

const wss = new WebSocket.Server({ server, ...wsOptions });

// On passe "req" pour pouvoir lire l'URL demandée par le client
wss.on('connection', (clientWs, req) => {
    
    // C'est ici que la magie opère : on récupère le chemin exact (ex: /revendeur1 ou /@abess237)
    const requestedPath = req.url; 
    
    // On construit l'URL cible dynamiquement
    const targetUrl = `ws://${TARGET_ADDR}${requestedPath}`;
    console.log(`Redirection de la connexion vers : ${targetUrl}`);

    const targetWs = new WebSocket(targetUrl, wsOptions);

    // VPS -> Client
    targetWs.on('message', (data) => {
        if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(data, { binary: true });
        }
    });

    // Client -> VPS
    clientWs.on('message', (data) => {
        if (targetWs.readyState === WebSocket.OPEN) {
            targetWs.send(data, { binary: true });
        }
    });

    // Nettoyage des connexions
    targetWs.on('error', () => clientWs.close());
    targetWs.on('close', () => clientWs.close());
    clientWs.on('close', () => targetWs.close());
    clientWs.on('error', () => targetWs.close());
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ultra-Fast Dynamic Proxy démarré sur le port ${PORT} -> ${TARGET_ADDR}`);
});
