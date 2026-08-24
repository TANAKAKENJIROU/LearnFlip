declare module 'sql.js' {
  export type SqlValue = string | number | Uint8Array | null

  export interface Database {
    run(sql: string, params?: SqlValue[]): void
    exec(sql: string): void
    prepare(sql: string): Statement
    export(): Uint8Array
    close(): void
  }

  export interface Statement {
    bind(params?: SqlValue[]): void
    step(): boolean
    getAsObject(): Record<string, SqlValue>
    free(): void
  }

  export interface SqlJsStatic {
    Database: new (data?: Uint8Array) => Database
  }

  export interface InitSqlJsConfig {
    locateFile?: (file: string) => string
    wasmBinary?: Uint8Array | Buffer
  }

  export default function initSqlJs(config?: InitSqlJsConfig): Promise<SqlJsStatic>
}
