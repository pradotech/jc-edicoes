import 'dotenv/config';
import { Client } from 'basic-ftp';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

const host = process.env.FTP_HOST;
const port = Number(process.env.FTP_PORT || '21');
const user = process.env.FTP_USER;
const password = process.env.FTP_PASSWORD;
const remoteDir = process.env.FTP_REMOTE_DIR || '/';
const secure = process.env.FTP_SECURE === 'true';

if (!host || !user || !password) {
  console.error(
    'Erro: defina FTP_HOST, FTP_USER e FTP_PASSWORD no arquivo .env antes de rodar o deploy.',
  );
  process.exit(1);
}

if (!existsSync(distDir)) {
  console.error('Erro: pasta dist/ não encontrada. Execute npm run build primeiro.');
  process.exit(1);
}

async function deploy() {
  const client = new Client(30_000);
  client.ftp.verbose = false;

  try {
    console.log(`Conectando em ${host}:${port} (${secure ? 'FTPS' : 'FTP'})...`);
    await client.access({
      host,
      port,
      user,
      password,
      secure,
      secureOptions: secure ? { rejectUnauthorized: false } : undefined,
    });

    await client.ensureDir(remoteDir);
    await client.cd(remoteDir);

    // Limpa apenas a pasta assets/ antiga para não acumular bundles obsoletos,
    // preservando arquivos do servidor como .well-known ou cgi-bin.
    const itens = await client.list();
    if (itens.some((item) => item.name === 'assets' && item.isDirectory)) {
      console.log('Limpando assets antigos no servidor...');
      await client.removeDir('assets');
    }

    console.log(`Enviando arquivos de dist/ para ${remoteDir}...`);
    await client.uploadFromDir(distDir, remoteDir);

    console.log('Deploy via FTP concluído com sucesso!');
  } catch (err) {
    console.error('Falha no deploy via FTP:', err);
    process.exitCode = 1;
  } finally {
    client.close();
  }
}

void deploy();
