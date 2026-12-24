declare module "node:sqlite" {
  export class DatabaseSync {
    constructor(alamat: string, pilihan?: { readOnly?: boolean });
    prepare(sql: string): { all(...nilai: unknown[]): Record<string, unknown>[]; run(...nilai: unknown[]): unknown };
    exec(sql: string): void;
    close(): void;
  }
}
