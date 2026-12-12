import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gainflowAuth } from '../auth';
import { gainflowApi, GainflowMeta } from '../common/client';

export const searchWebAction = createAction({
  name: 'search_web',
  classification: 'SEARCH',
  auth: gainflowAuth,
  displayName: 'Search the Web',
  description:
    'Search the web and get titles, URLs, dates and snippets, with domain, freshness and category filters.',
  audience: 'both',
  aiMetadata: {
    description:
      'Run a web search and return ranked results with title, URL, domain, publish date and a query-focused snippet; can also read the top 5 result pages as Markdown. Snippets come from a search index and can be days or months old, so pass a result URL to Scrape URL for what a page says now. Reads only, safe to retry.',
    idempotent: true,
  },
  props: {
    query: Property.ShortText({
      displayName: 'Query',
      description: 'What to search for, for example "Gainflow web data API pricing".',
      required: true,
    }),
    limit: Property.Number({
      displayName: 'Number of Results',
      description: 'How many results to return, 1 to 20.',
      required: false,
      defaultValue: 5,
    }),
    include_domains: Property.Array({
      displayName: 'Only These Domains',
      description: 'Optional. Return results only from these domains, for example docs.gainflow.ai.',
      required: false,
    }),
    freshness: Property.StaticDropdown({
      displayName: 'Published Within',
      required: false,
      options: {
        options: [
          { label: 'The last day', value: 'day' },
          { label: 'The last week', value: 'week' },
          { label: 'The last month', value: 'month' },
          { label: 'The last year', value: 'year' },
        ],
      },
    }),
    category: Property.StaticDropdown({
      displayName: 'Category',
      required: false,
      options: {
        options: [
          { label: 'News', value: 'news' },
          { label: 'Research papers', value: 'research' },
          { label: 'Developer docs and code', value: 'developer' },
          { label: 'PDF documents', value: 'pdf' },
        ],
      },
    }),
    country: Property.ShortText({
      displayName: 'Country',
      description: 'Optional two-letter country code for local results. Default US.',
      required: false,
    }),
    read_results: Property.Checkbox({
      displayName: 'Read the Top Results',
      description:
        "Also read the top 5 result pages now and return each one's Markdown (+1 credit per page).",
      required: false,
      defaultValue: false,
    }),
  },
  async run(context) {
    const props = context.propsValue;
    const domains = (props.include_domains ?? [])
      .map((domain) => String(domain).trim())
      .filter((domain) => domain.length > 0);
    const response = await gainflowApi.sendRequest<SearchResponse>({
      apiKey: context.auth.secret_text,
      method: HttpMethod.POST,
      path: '/v1/search',
      body: gainflowApi.withoutUndefined({
        query: props.query.trim(),
        limit:
          props.limit === undefined || props.limit === null
            ? undefined
            : Math.min(20, Math.max(1, Math.round(props.limit))),
        include_domains: domains.length > 0 ? domains : undefined,
        freshness: props.freshness ?? undefined,
        category: props.category ?? undefined,
        country: gainflowApi.countryCode(props.country),
        scrape_options: props.read_results ? { formats: ['markdown'] } : undefined,
      }),
    });
    const { data, meta } = response;
    return {
      request_id: meta.request_id,
      query: data.query,
      result_count: data.results.length,
      results: data.results.map((result) => ({
        position: result.position,
        title: result.title,
        url: result.url,
        domain: result.domain ?? null,
        snippet: result.snippet ?? null,
        published_at: result.published_at ?? null,
        markdown: result.scrape?.markdown ?? null,
      })),
      credits_used: meta.credits_used ?? null,
      credits_remaining: meta.credits_remaining ?? null,
    };
  },
});

type SearchResponse = {
  data: {
    query: string;
    results: {
      position: number;
      title: string;
      url: string;
      domain?: string;
      snippet?: string | null;
      published_at?: string | null;
      scrape?: { markdown?: string | null } | null;
    }[];
  };
  meta: GainflowMeta;
};
