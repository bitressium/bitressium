import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      headline: z.string(),
      summary: z.string(),
      order: z.number(),
      // Things to settle first. Each shows a "Still needed" box and blocks launch.
      pending: z.array(z.string()).default([]),
      // Unpublished work never reaches the built site.
      published: z.boolean(),
      url: z.url().optional(),
      screenshot: image().optional(),
      screenshotAlt: z.string().optional(),
      phoneScreenshot: image().optional(),
      phoneScreenshotAlt: z.string().default('The same page on a phone.'),
      facts: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      factsSource: z.string().optional(),
      // Shown beside the case study when there are no figures to show.
      parts: z.array(z.string()).default([]),
      gallery: z.array(z.object({ image: image(), alt: z.string(), caption: z.string() })).default([]),
    }),
});

export const collections = { work };
