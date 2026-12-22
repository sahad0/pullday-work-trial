import postgres, { type Sql, type TransactionSql } from 'postgres';

export type { Sql, TransactionSql };

// For helpers that run either on their own or inside a transaction.
export type Db = Sql | TransactionSql;

const DATE_OID = 1082;

export function createDb(url: string): Sql {
  return postgres(url, {
    // The database allows 60 connections in total and every function worker has its own pool.
    max: 2,
    idle_timeout: 20,
    connect_timeout: 10,
    // Both settings keep the client safe behind a transaction-mode pooler (Supavisor, port 6543).
    prepare: false,
    max_pipeline: 1,
    // Days stay 'YYYY-MM-DD' strings. As a JS Date they could shift by a day between timezones.
    types: {
      day: {
        to: DATE_OID,
        from: [DATE_OID],
        serialize: (day: string) => day,
        parse: (day: string) => day,
      },
    },
  });
}
