import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { SCHEMA_SQL } from './schema';

export const DB_PATH_TOKEN = 'DB_PATH_TOKEN';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private connection: DatabaseSync | null = null;

  constructor(
    @Optional() @Inject(DB_PATH_TOKEN) private readonly customDbPath?: string,
  ) {}

  onModuleInit(): void {
    const targetPath =
      this.customDbPath ?? process.env.DB_PATH ?? './data/newco.db';
    if (targetPath !== ':memory:') {
      const fullPath = resolve(targetPath);
      mkdirSync(dirname(fullPath), { recursive: true });
      this.connection = new DatabaseSync(fullPath);
      this.connection.exec('PRAGMA journal_mode = WAL;');
    } else {
      this.connection = new DatabaseSync(':memory:');
    }
    this.connection.exec('PRAGMA foreign_keys = ON;');
    this.connection.exec(SCHEMA_SQL);
  }

  onModuleDestroy(): void {
    this.connection?.close();
    this.connection = null;
  }

  get db(): DatabaseSync {
    if (!this.connection) {
      throw new Error('DatabaseService accessed before initialization');
    }
    return this.connection;
  }
}
