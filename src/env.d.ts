/// <reference types="astro/client" />

type Env = {
  DB: D1Database;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  DISCORD_INVITE_URL?: string;
};

declare namespace App {
  interface Locals {
    runtime: {
      env: Env;
    };
  }
}
