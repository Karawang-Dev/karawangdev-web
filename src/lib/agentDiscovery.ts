export const PUBLIC_DISCOVERY_LINK_HEADER = [
  '</llms.txt>; rel="alternate"; type="text/plain"',
  '</openapi.json>; rel="service-desc"; type="application/json"',
  '</.well-known/agent-card.json>; rel="describedby"; type="application/json"',
].join(', ');

/**
 * Serves machine-readable /.well-known discovery documents directly at the edge
 * so Cloudflare Pages dot-directory upload behavior never breaks agent discovery.
 */
export function handleWellKnownRequest(pathname: string): Response | null {
  if (pathname === '/.well-known/agent-card.json' || pathname === '/.well-known/agent.json') {
    const payload = {
      name: 'KarawangDev Community Portal',
      description:
        'Portal resmi komunitas developer, engineer, dan ekosistem open-source di Karawang, Indonesia. Menyediakan direktori proyek showcase, builder leaderboard, profil Developer Pass, dan agenda meetup lokal.',
      url: 'https://karawangdev.com',
      version: '1.0.0',
      provider: {
        organization: 'KarawangDev',
        url: 'https://karawangdev.com',
      },
      documentationUrl: 'https://karawangdev.com/llms.txt',
      iconUrl: 'https://karawangdev.com/logo-square.png',
      capabilities: {
        streaming: false,
        pushNotifications: false,
        stateTransitionHistory: false,
      },
      authentication: {
        schemes: ['none-for-public-read'],
      },
      defaultInputModes: ['application/json', 'text/plain'],
      defaultOutputModes: ['application/json', 'text/plain'],
      skills: [
        {
          id: 'community-ecosystem-snapshot',
          name: 'Community Ecosystem Snapshot',
          description:
            'Ambil data publik terstruktur mengenai proyek showcase open-source, leaderboard developer Karawang, community partners, dan agenda meetup.',
          endpoint: 'https://karawangdev.com/api/v1/community.json',
          openApiSpec: 'https://karawangdev.com/openapi.json',
          tags: ['karawang', 'developer-community', 'open-source', 'events', 'leaderboard'],
        },
        {
          id: 'llms-context-index',
          name: 'LLMs Text Context Index',
          description: 'Ringkasan terstruktur dan indeks ekosistem lengkap untuk AI Search & coding agents.',
          endpoint: 'https://karawangdev.com/llms.txt',
          fullEndpoint: 'https://karawangdev.com/llms-full.txt',
          tags: ['llms-txt', 'geo', 'documentation'],
        },
      ],
    };

    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  if (pathname === '/.well-known/api-catalog') {
    const catalog = {
      linkset: [
        {
          anchor: 'https://karawangdev.com/api/v1/community.json',
          'service-desc': [
            {
              href: 'https://karawangdev.com/openapi.json',
              type: 'application/openapi+json',
            },
          ],
          'service-doc': [
            {
              href: 'https://karawangdev.com/llms.txt',
              type: 'text/plain',
            },
          ],
          status: [
            {
              href: 'https://karawangdev.com/api/v1/community.json',
              type: 'application/json',
            },
          ],
        },
      ],
    };

    return new Response(JSON.stringify(catalog, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/linkset+json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  if (pathname === '/.well-known/security.txt') {
    const body = [
      'Contact: https://github.com/Karawang-Dev/karawangdev-web/security/advisories/new',
      'Contact: https://karawangdev.com/tree',
      'Expires: 2027-12-31T23:59:59Z',
      'Preferred-Languages: id, en',
      'Canonical: https://karawangdev.com/.well-known/security.txt',
      'Policy: https://github.com/Karawang-Dev/karawangdev-web/blob/main/CODE_OF_CONDUCT.md',
    ].join('\n');

    return new Response(`${body}\n`, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  return null;
}
