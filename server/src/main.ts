import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { env } from './env.js';

const app = await NestFactory.create(AppModule);
configureApp(app);
await app.listen(env.PORT, env.HOST);
new Logger('Bootstrap').log(`API: http://${env.HOST}:${env.PORT}/api`);
