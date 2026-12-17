import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../config/database.config';

config();

/** DataSource da CLI do TypeORM (`npm run migration:run`). */
export default new DataSource(databaseOptions());
