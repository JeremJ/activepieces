import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gainflowAuth } from '../auth';
import {
  COUNTRY_DESCRIPTION,
  gainflowApi,
  GainflowMeta,
} from '../common/client';

export const mapSiteAction = createAction({
  name: 'map_site',
  classification: 'SEARCH',
  auth: gainflowAuth,
  displayName: 'Map a Site',
  description:
    'List the page URLs found on a website, to see which pages exist before you scrape them.',
  audience: 'both',
  aiMetadata: {
    description:
      'Discover URLs on one website from its robots.txt, sitemaps and page links, optionally filtered by a keyword, and return them as a list. Use it to find the right page on a known site before Scrape URL; use Search the Web to find pages across many sites. Reads only, safe to retry.',
    idempotent: true,
  },
  props: {
    url: Property.ShortText({
      displayName: 'URL',
      description: 'The site to map, for example https://docs.gainflow.ai.',
      required: true,
    }),
    search: Property.ShortText({
      displayName: 'Search',
      description:
        'Optional word to keep only URLs that match it, for example "pricing" (200 characters at most).',
      required: false,
    }),
    limit: Property.Number({
      displayName: 'Max URLs',
      description: 'Maximum number of URLs to return, 1 to 5,000.',
      required: false,
      defaultValue: 100,
    }),
    include_subdomains: Property.Checkbox({
      displayName: 'Include Subdomains',
      description: 'Also list pages on subdomains of the site.',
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
    const search = props.search?.trim();
    const response = await gainflowApi.sendRequest<MapResponse>({
      apiKey: context.auth.secret_text,
      method: HttpMethod.POST,
      path: '/v1/map',
      body: gainflowApi.withoutUndefined({
        url: props.url.trim(),
        search: search ? search : undefined,
        limit:
          props.limit === undefined || props.limit === null
            ? undefined
            : Math.min(5000, Math.max(1, Math.round(props.limit))),
        include_subdomains: props.include_subdomains ?? undefined,
        country: gainflowApi.countryCode(props.country),
      }),
    });
    const { data, meta } = response;
    return {
      request_id: meta.request_id,
      url: data.url,
      url_count: data.links.length,
      links: data.links.map((link) => ({
        url: link.url,
        text: link.text ?? null,
      })),
      credits_used: meta.credits_used ?? null,
      credits_remaining: meta.credits_remaining ?? null,
    };
  },
});

type MapResponse = {
  data: {
    url: string;
    links: { url: string; text?: string }[];
  };
  meta: GainflowMeta;
};
