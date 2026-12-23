// node:sqlite ada sejak Node 22, tetapi @types/node 20 belum mengenalnya. Hapus berkas ini sesudah @types/node naik ke 22.
declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(alamat: string, pilihan?: { readOnly?: boolean });
    prepare(sql: string): { all(...nilai: unknown[]): Record<string, unknown>[]; run(...nilai: unknown[]): unknown };
    exec(sql: string): void;
    close(): void;
  }
}
