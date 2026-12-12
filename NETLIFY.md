# JanaMitra on Netlify

This package includes the exported classifier and a Node server function for /api/*.
Use Node 22 or 24. The public folder alone cannot run the server function.

Claim the site in Netlify first. In Project configuration → Environment variables, set GROQ_API_KEY with Functions access for production. Use a fresh key. Never include secrets in public files. Optional GROQ_MODEL defaults to openai/gpt-oss-120b. Redeploy after changing environment variables.

From this directory in a terminal authenticated to the account that owns the claimed site, run

    npm ci
    npm run build
    node test-netlify.mjs
    npx netlify-cli@27.29.0 login
    npx netlify-cli@27.29.0 deploy --prod --no-build --site janamitra --dir public --functions netlify/functions

Use the site ID instead of the name if you renamed the site. Check /api/config for {"available":true}. This only tests that a key is set. Ask "PMUY documents". Check the answer label and source excerpt to verify generation. Without a working key or eligible live excerpt, responses use saved guidance. The chat automatically requests Groq processing for supported questions with usable source excerpts. Government lookups are limited to catalogue pages.

The production function is public. A per-IP limit is configured. Review account limits, possible costs and quota settings in both dashboards before promoting the demo.

## National Portal directory

The function checks https://www.india.gov.in/my-government/schemes in parallel with scheme lookups. It extracts only recognized myScheme directory links and caches the result for five minutes. If retrieval fails it labels the last bundled links as saved. No question or personal details are sent to the directory. The directory links are separate from scheme evidence and are never passed to Groq.
