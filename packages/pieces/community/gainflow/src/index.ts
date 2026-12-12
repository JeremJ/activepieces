import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { createPiece, PieceCategory } from '@activepieces/pieces-framework';
import { lookupBrandAction } from './lib/actions/lookup-brand';
import { mapSiteAction } from './lib/actions/map-site';
import { scrapeUrlAction } from './lib/actions/scrape-url';
import { searchWebAction } from './lib/actions/search-web';
import { gainflowAuth } from './lib/auth';
import { GAINFLOW_API_URL } from './lib/common/client';

export const gainflow = createPiece({
  displayName: 'Gainflow',
  description:
    'Web data API: read any page or PDF as Markdown or JSON, search the web, map a site, and look up a brand kit and KYB data by domain.',
  auth: gainflowAuth,
  minimumSupportedRelease: '0.88.2',
  logoUrl: 'https://cdn.activepieces.com/pieces/gainflow.png',
  categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE, PieceCategory.PRODUCTIVITY],
  authors: ['JeremJ'],
  actions: [
    scrapeUrlAction,
    searchWebAction,
    mapSiteAction,
    lookupBrandAction,
    createCustomApiCallAction({
      auth: gainflowAuth,
      baseUrl: () => GAINFLOW_API_URL,
      props: {
        url: {
          description: `Full URL, or a path relative to ${GAINFLOW_API_URL}, for example /v1/account/balance`,
          placeholder: '/v1/account/balance',
        },
      },
      authMapping: async (auth) => ({
        Authorization: `Bearer ${auth.secret_text}`,
      }),
    }),
  ],
  triggers: [],
});
