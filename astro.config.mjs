import { defineConfig } from 'astro/config';
import mermaid from 'astro-mermaid';
import starlight from '@astrojs/starlight';

export default defineConfig({
  integrations: [
    mermaid(),
    starlight({
      title: 'Weather Starter Docs',
      sidebar: [
        {
          label: 'Guides',
          items: ['getting-started', 'development-workflow', 'architecture'],
        },
        {
          label: 'Reference',
          items: ['backend-rest-api', 'database-schema', 'frontend', 'scripts-and-configuration'],
        },
      ],
    }),
  ],
});
