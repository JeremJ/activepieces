# Gainflow

[Gainflow](https://gainflow.ai) is a web data API. This piece reads pages and PDFs as Markdown or JSON, searches the web, maps a site, and looks up a company's brand kit and KYB data by domain.

## Actions

1. **Scrape URL**: read a page or PDF as it is right now (for example https://gainflow.ai/pricing) and get Markdown, HTML, links or schema.org data, plus fields extracted as JSON from a plain-English prompt.
2. **Search the Web**: ranked results with title, URL, date and snippet, with domain, freshness and category filters; optionally reads the top 5 pages.
3. **Map a Site**: list the page URLs found on a website, optionally filtered by a keyword.
4. **Look Up Brand**: logos, colors, fonts, slogan and contacts for a domain, plus an optional KYB audit with NAICS, SIC and MCC codes.
5. **Custom API Call**: any other endpoint of the [Gainflow API](https://docs.gainflow.ai).

## Authentication

1. Sign in at [app.gainflow.ai](https://app.gainflow.ai).
2. Open [API Keys](https://app.gainflow.ai/api-keys) and create a key.
3. Paste the key (it starts with `gf_live_`) into the connection.

Every new account gets 1,000 free credits.
