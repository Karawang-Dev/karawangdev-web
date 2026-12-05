/// <reference types="astro/client" />

type Env = {
  DB: D1Database;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  DISCORD_INVITE_URL?: string;
  DISCORD_WEBHOOK_ANNOUNCEMENTS?: string;
  DISCORD_WEBHOOK_WEEKLY_DIGEST?: string;
  DISCORD_WEBHOOK_SHOWCASE?: string;
  DISCORD_WEBHOOK_ADMIN?: string;
  DISCORD_WEBHOOK_INTRODUCE?: string;
  CRON_SECRET?: string;
};

declare namespace App {
  interface Locals {
    runtime: {
      env: Env;
    };
  }
}
