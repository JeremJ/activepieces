import { HttpMethod } from '@activepieces/pieces-common';
import { createAction, Property } from '@activepieces/pieces-framework';
import { gainflowAuth } from '../auth';
import { gainflowApi, GainflowMeta } from '../common/client';

export const lookupBrandAction = createAction({
  name: 'lookup_brand',
  classification: 'READ',
  auth: gainflowAuth,
  displayName: 'Look Up Brand',
  description:
    "Get a company's brand kit from its domain: logos, colors, fonts, slogan and contacts, plus an optional KYB audit with NAICS, SIC and MCC codes.",
  audience: 'both',
  aiMetadata: {
    description:
      "Look up one company by its domain and return its brand kit (name, slogan, logo and icon URLs, colors, fonts, emails, socials) and, when KYB is on, a merchant underwriting audit written from the company's public pages (business model, NAICS 2022, SIC, MCC and risk tier, legal name, readiness, red flags, sanctions screening). Answers are cached up to 30 days. Reads only, safe to retry.",
    idempotent: true,
  },
  props: {
    domain: Property.ShortText({
      displayName: 'Domain',
      description: "The company's domain, for example gainflow.ai. A full URL also works.",
      required: true,
    }),
    include_kyb: Property.Checkbox({
      displayName: 'Include KYB Audit',
      description:
        'Add the KYB and merchant underwriting audit: business model, NAICS, SIC and MCC codes, legal entity, risk signals and sanctions screening.',
      required: false,
      defaultValue: true,
    }),
    refresh: Property.Checkbox({
      displayName: 'Read the Site Again',
      description:
        "Read the company's site now instead of using a saved answer (up to 30 days old).",
      required: false,
      defaultValue: false,
    }),
  },
  async run(context) {
    const props = context.propsValue;
    const domain = brandDomain(props.domain);
    const response = await gainflowApi.sendRequest<BrandResponse>({
      apiKey: context.auth.secret_text,
      method: HttpMethod.GET,
      path: `/v1/brands/${encodeURIComponent(domain)}`,
      queryParams: {
        include: props.include_kyb === false ? 'styleguide' : 'styleguide,kyb',
        ...(props.refresh ? { refresh: 'true' } : {}),
      },
    });
    const { data, meta } = response;
    const kyb = data.kyb ?? null;
    const colors = data.colors ?? [];
    return {
      request_id: meta.request_id,
      domain: data.domain,
      url: data.url ?? null,
      name: data.name ?? null,
      slogan: data.slogan ?? null,
      description: data.description ?? null,
      logo_url: data.assets?.logo_cdn_url ?? data.assets?.logo_url ?? null,
      icon_url: data.assets?.icon_url ?? null,
      primary_color: colors.find((color) => color.role === 'primary')?.hex ?? null,
      accent_color: colors.find((color) => color.role === 'accent')?.hex ?? null,
      background_color: colors.find((color) => color.role === 'background')?.hex ?? null,
      colors: gainflowApi.joinList(colors.map((color) => `${color.hex} (${color.role})`)),
      fonts: gainflowApi.joinList((data.fonts ?? []).map((font) => font.family)),
      emails: gainflowApi.joinList(data.contact?.emails),
      phones: gainflowApi.joinList(data.contact?.phones),
      kyb_business_model: kyb?.business_model ?? null,
      kyb_naics_code: kyb?.naics_2022?.code ?? null,
      kyb_naics_title: kyb?.naics_2022?.title ?? null,
      kyb_sic_code: kyb?.sic?.code ?? null,
      kyb_sic_title: kyb?.sic?.title ?? null,
      kyb_mcc_code: kyb?.mcc?.code ?? null,
      kyb_mcc_title: kyb?.mcc?.title ?? null,
      kyb_mcc_risk_tier: kyb?.mcc?.risk_tier ?? null,
      kyb_legal_name: kyb?.entity?.legal_name ?? null,
      kyb_operating_country: kyb?.entity?.operating_country ?? null,
      kyb_readiness: kyb?.underwriting?.readiness ?? null,
      kyb_risk_score: kyb?.underwriting?.risk_score ?? null,
      kyb_red_flags: gainflowApi.joinList(
        (kyb?.underwriting?.red_flags ?? [])
          .map((flag) => flag.message ?? '')
          .filter((message) => message.length > 0)
      ),
      kyb_sanctions_status: kyb?.sanctions_screening?.status ?? null,
      cached: meta.cached ?? false,
      credits_used: meta.credits_used ?? null,
      credits_remaining: meta.credits_remaining ?? null,
    };
  },
});

function brandDomain(value: string): string {
  const trimmed = value.trim();
  const withoutScheme = trimmed.replace(/^https?:\/\//i, '');
  const host = withoutScheme.split(/[/?#]/)[0] ?? withoutScheme;
  return host.replace(/^www\./i, '').toLowerCase();
}

type CodeTitle = { code: string; title?: string };

type BrandResponse = {
  data: {
    domain: string;
    url?: string;
    name?: string | null;
    slogan?: string | null;
    description?: string | null;
    assets?: {
      logo_url?: string | null;
      logo_cdn_url?: string | null;
      icon_url?: string | null;
    } | null;
    colors?: { hex: string; role: string }[];
    fonts?: { family: string }[];
    contact?: { emails?: string[]; phones?: string[] } | null;
    kyb?: {
      business_model?: string;
      naics_2022?: CodeTitle | null;
      sic?: CodeTitle | null;
      mcc?: (CodeTitle & { risk_tier?: string }) | null;
      entity?: {
        legal_name?: string | null;
        operating_country?: string | null;
      } | null;
      underwriting?: {
        readiness?: string;
        risk_score?: number;
        red_flags?: { message?: string }[];
      } | null;
      sanctions_screening?: { status?: string } | null;
    } | null;
  };
  meta: GainflowMeta;
};
