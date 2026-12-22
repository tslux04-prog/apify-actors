# Website to Markdown for AI & RAG, with llms.txt

One row per page: Markdown, title, description, language, dates and an estimated token count. Tables, code blocks and links stay intact.

You also get:

- **llms.txt:** a ready file in the key-value store that lists your pages for AI assistants. Put it at the root of your website.
- **Chunks (optional):** pieces of the size you choose, each with its heading path, for example `["Install", "Windows"]`

## Use cases

- Feed product docs or a help center to a chatbot
- Build a RAG index without writing a crawler
- Publish an llms.txt for your own website

## Good to know

- Pages are read as plain HTML, which is fast and cheap. Websites that show their text only with JavaScript give no result.
- The Actor follows robots.txt and reads each website one page at a time.
- Token counts are estimates: about four letters per token, one per Asian character.
- Check that you may reuse the text of websites you do not own.

## Pricing

Pay per result.
