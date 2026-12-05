import type { APIRoute } from 'astro';
import { SITE_ORIGIN } from '../lib/site';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export const OPTIONS: APIRoute = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const GET: APIRoute = async () => {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'KarawangDev Public Ecosystem API',
      version: '1.0.0',
      description:
        'Read-only public API & discovery endpoints for KarawangDev — showcase repositories, builder leaderboard, active community partners, meetup schedule, and developer SVG badges.',
      contact: {
        name: 'KarawangDev',
        url: `${SITE_ORIGIN}/tree`,
      },
      license: {
        name: 'MIT',
        url: 'https://github.com/Karawang-Dev/karawangdev-web/blob/main/LICENSE',
      },
    },
    servers: [
      {
        url: SITE_ORIGIN,
        description: 'KarawangDev Production Edge',
      },
    ],
    paths: {
      '/api/v1/community.json': {
        get: {
          operationId: 'getCommunitySnapshot',
          summary: 'Get structured KarawangDev ecosystem snapshot',
          description:
            'Returns non-sensitive public data: community stats, official repos, ranked showcase projects, top builder leaderboard, community partners, and event schedules.',
          responses: {
            '200': {
              description: 'Public community ecosystem JSON snapshot',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      schemaVersion: { type: 'string' },
                      generatedAt: { type: 'string', format: 'date-time' },
                      organization: { type: 'object' },
                      stats: { type: 'object' },
                      officialProjects: { type: 'array', items: { type: 'object' } },
                      showcaseProjects: { type: 'array', items: { type: 'object' } },
                      leaderboard: { type: 'array', items: { type: 'object' } },
                      partners: { type: 'array', items: { type: 'object' } },
                      events: { type: 'array', items: { type: 'object' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/llms.txt': {
        get: {
          operationId: 'getLlmsSummary',
          summary: 'Get concise AI/LLM context index',
          responses: {
            '200': {
              description: 'Markdown/plain-text overview for LLMs and AI agents',
              content: {
                'text/plain': {
                  schema: { type: 'string' },
                },
              },
            },
          },
        },
      },
      '/llms-full.txt': {
        get: {
          operationId: 'getLlmsFullIndex',
          summary: 'Get full AI/LLM ecosystem directory',
          responses: {
            '200': {
              description: 'Detailed plain-text index of repos, partners, events, and members',
              content: {
                'text/plain': {
                  schema: { type: 'string' },
                },
              },
            },
          },
        },
      },
      '/api/badge/{username}': {
        get: {
          operationId: 'getMemberSvgBadge',
          summary: 'Get dynamic SVG Developer Pass badge for a member',
          parameters: [
            {
              name: 'username',
              in: 'path',
              required: true,
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': {
              description: 'Dynamic SVG badge card',
              content: {
                'image/svg+xml': {
                  schema: { type: 'string' },
                },
              },
            },
          },
        },
      },
      '/api/badge/repo/{id}': {
        get: {
          operationId: 'getShowcaseRepoSvgBadge',
          summary: 'Get dynamic SVG rank badge for a showcase project',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
            },
          ],
          responses: {
            '200': {
              description: 'Dynamic SVG showcase rank card',
              content: {
                'image/svg+xml': {
                  schema: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  };

  return new Response(JSON.stringify(spec, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/openapi+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      ...CORS_HEADERS,
    },
  });
};
