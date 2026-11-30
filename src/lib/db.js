import 'dotenv/config';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('A variável DATABASE_URL não está configurada.');
}

pg.types.setTypeParser(1114, (valor) => new Date(`${valor.replace(' ', 'T')}Z`));

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (error) => {
  console.error('Erro inesperado no pool PostgreSQL.', error);
});

async function query(text, values) {
  return pool.query(text, values);
}

async function withTransaction(executar) {
  const client = await pool.connect();
  let erroParaLiberar;
  try {
    await client.query('BEGIN');
    const resultado = await executar(client);
    await client.query('COMMIT');
    return resultado;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (erroRollback) {
      erroParaLiberar = erroRollback;
      throw new AggregateError([error, erroRollback], 'Falha ao reverter a transação.');
    }
    throw error;
  } finally {
    client.release(erroParaLiberar);
  }
}

export { query, withTransaction };
