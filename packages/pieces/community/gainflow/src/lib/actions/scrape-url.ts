import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gainflowAuth } from '../auth';
import {
  COUNTRY_DESCRIPTION,
  gainflowApi,
  GainflowMeta,
} from '../common/client';

const SECONDS_PER_HOUR = 3600;

export const scrapeUrlAction = createAction({
  name: 'scrape_url',
  classification: 'READ',
  auth: gainflowAuth,
  displayName: 'Scrape URL',
  description:
    'Read a web page or PDF as it is right now and get clean Markdown, the title and, if you ask, fields pulled out as JSON.',
  audience: 'both',
  aiMetadata: {
    description:
      'Fetch one public web page or PDF live and return its content as Markdown (optionally HTML, links, schema.org data, or JSON fields extracted from a plain-English prompt). Use when you already know the URL; use Search the Web to find pages first and Map a Site to list URLs on a site. Reads only, safe to retry.',
    idempotent: true,
  },
  props: {
    url: Property.ShortText({
      displayName: 'URL',
      description:
        'The page or PDF to read, for example https://gainflow.ai/pricing. Pages that need a full browser are rendered automatically.',
      required: true,
    }),
    formats: Property.StaticMultiSelectDropdown({
      displayName: 'Formats',
      description: 'What to return for the page. Markdown is the default.',
      required: false,
      defaultValue: ['markdown'],
      options: {
        options: [
          { label: 'Markdown', value: 'markdown' },
          { label: 'HTML', value: 'html' },
          { label: 'Links on the page', value: 'links' },
          { label: 'Structured data (schema.org and OpenGraph)', value: 'structured' },
        ],
      },
    }),
    extract_prompt: Property.LongText({
      displayName: 'Fields to Extract',
      description:
        'Optional. The fields you want as JSON, in plain English, for example "plan names and monthly prices". They come back in **extracted** next to the Markdown (+4 credits).',
      required: false,
    }),
    only_main_content: Property.Checkbox({
      displayName: 'Main Content Only',
      description: 'Leave out navigation, headers and footers.',
      required: false,
      defaultValue: true,
    }),
    max_tokens: Property.Number({
      displayName: 'Max Tokens',
      description:
        'Optional. Cut the Markdown to about this many tokens (100 to 200,000) on a section boundary. Leave empty for the whole page.',
      required: false,
    }),
    max_age_hours: Property.Number({
      displayName: 'Max Cache Age (Hours)',
      description:
        'Optional. A copy read up to this many hours ago comes back at once. Default 24; enter 0 to always read the page live.',
      required: false,
    }),
    render_js: Property.Checkbox({
      displayName: 'Always Use a Browser',
      description:
        'Render the page in a real browser every time. Without it, Gainflow switches to a browser by itself when a page needs one.',
      required: false,
      defaultValue: false,
    }),
    country: Property.ShortText({
      displayName: 'Country',
      description: COUNTRY_DESCRIPTION,
      required: false,
    }),
  },
  async run(context) {
    const props = context.propsValue;
    const prompt = props.extract_prompt?.trim();
    const formats = props.formats && props.formats.length > 0 ? props.formats : ['markdown'];
    const response = await gainflowApi.sendRequest<ScrapeResponse>({
      apiKey: context.auth.secret_text,
      method: HttpMethod.POST,
      path: '/v1/scrape',
      body: gainflowApi.withoutUndefined({
        url: props.url.trim(),
        formats,
        extract: prompt ? { prompt } : undefined,
        only_main_content: props.only_main_content ?? undefined,
        max_tokens: props.max_tokens ?? undefined,
        max_age_sec:
          props.max_age_hours === undefined || props.max_age_hours === null
            ? undefined
            : Math.max(0, props.max_age_hours) * SECONDS_PER_HOUR,
        render_js: props.render_js ?? undefined,
        country: gainflowApi.countryCode(props.country),
      }),
    });
    const { data, meta } = response;
    const extracted = data.extracted ?? null;
    return {
      request_id: meta.request_id,
      url: data.url,
      final_url: data.final_url ?? data.url,
      title: data.title ?? null,
      description: data.metadata?.description ?? null,
      language: data.metadata?.language ?? null,
      markdown: data.markdown ?? null,
      html: data.html ?? null,
      links: data.links ? data.links.map((link) => link.url).join('\n') : null,
      structured: data.structured ?? null,
      extracted,
      extracted_json: extracted === null ? null : JSON.stringify(extracted),
      status_code: meta.status_code ?? null,
      truncated: meta.truncated ?? false,
      cached: meta.cached ?? false,
      fetched_at: meta.fetched_at ?? null,
      credits_used: meta.credits_used ?? null,
      credits_remaining: meta.credits_remaining ?? null,
    };
  },
});

type ScrapeResponse = {
  data: {
    url: string;
    final_url?: string;
    title?: string;
    metadata?: { description?: string; language?: string };
    markdown?: string;
    html?: string;
    links?: { url: string }[];
    structured?: Record<string, unknown>;
    extracted?: unknown;
  };
  meta: GainflowMeta;
};
