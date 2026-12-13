import { readFileSync } from 'node:fs';
import { BlockList, createConnection, isIPv4 } from 'node:net';
import { createServer } from 'node:tls';

const [host, portText = '443', upstreamPortText = '3000'] = process.argv.slice(2);
const port = Number(portText);
const upstreamPort = Number(upstreamPortText);

if (!isIPv4(host ?? '') || ![port, upstreamPort].every((value) => Number.isInteger(value) && value >= 1 && value <= 65535)) {
  throw new Error('Usage: node scripts/lan-https.mjs <Windows LAN IPv4> [HTTPS port] [loopback app port]');
}

const clients = new BlockList();
clients.addSubnet(host, 24, 'ipv4');
const tlsDirectory = new URL('../.lan-tls/', import.meta.url);

const server = createServer({
  key: readFileSync(new URL('server.key', tlsDirectory)),
  cert: readFileSync(new URL('server.crt', tlsDirectory)),
  minVersion: 'TLSv1.2',
  ALPNProtocols: ['http/1.1'],
}, (client) => {
  const address = client.remoteAddress;
  if (!address || !clients.check(address, 'ipv4')) {
    client.destroy();
    return;
  }

  const app = createConnection({ host: '127.0.0.1', port: upstreamPort });
  client.on('error', () => app.destroy());
  app.on('error', () => client.destroy());
  client.on('close', () => app.destroy());
  app.on('close', () => client.destroy());
  client.pipe(app);
  app.pipe(client);
});

server.listen(port, host, () => {
  console.log(`Chess Arena LAN HTTPS listening on ${host}:${port}`);
});
