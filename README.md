This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Docker Compose and Grafana

Run these commands from the directory containing `compose.yaml`. The stack uses a
production Next.js build, a local PostgreSQL database, and the Inngest Dev Server.
It provisions Prometheus and the Workflow Fabric dashboard automatically.

1. Copy `.env.docker.example` to `.env.docker` and set three distinct random
   values for `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, and
   `GRAFANA_ADMIN_PASSWORD`. Run the following command once per value. Hex
   characters are safe to use in the PostgreSQL connection URL.

   ```sh
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

2. Build and start the stack. The initial build downloads dependencies and
   fonts. Later starts can omit `--build` when the source has not changed.

   ```sh
   docker compose --env-file .env.docker up -d --build --wait
   docker compose --env-file .env.docker ps
   ```

3. Open [Workflow Fabric](http://localhost:3100) or the
   [Inngest Dev Server](http://localhost:8290). Open the
   [Workflow Fabric Grafana dashboard](http://localhost:3101/d/workflow-fabric/workflow-fabric)
   and sign in as `admin` with `GRAFANA_ADMIN_PASSWORD`. Allow at least
   one 15-second scrape interval for data to appear.

The dashboard shows Prometheus scrape status, PostgreSQL probe status and
duration, and Node.js uptime, CPU, and memory. The Inngest route currently
registers zero functions, so the dashboard measures application and database
health. Set `POLAR_ACCESS_TOKEN` and `POLAR_SUCCESS_URL` in `.env.docker` if
you use the Polar sandbox.

Compose applies the checked-in Prisma migrations before starting Next.js.
PostgreSQL, Prometheus, and Grafana data persist in named volumes. Stop the
stack with `docker compose --env-file .env.docker down`. The published ports
are bound to localhost for use on this machine.

### Development server

#### GitHub and Google sign-in

Set the server's `BETTER_AUTH_URL` to the origin users open in their browsers.
Use `http://localhost:3000` for the standard dev server or
`http://localhost:3100` for the default Docker Compose setup.

- GitHub: Create a GitHub OAuth app, set its authorization callback to
  `<BETTER_AUTH_URL>/api/auth/callback/github`, then set `GITHUB_CLIENT_ID`
  and `GITHUB_CLIENT_SECRET`.
- Google: Create a Google OAuth Web application client, add
  `<BETTER_AUTH_URL>/api/auth/callback/google` as an authorized redirect URI,
  then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

For Docker Compose, put these values in `.env.docker`. For the dev server,
put them in `.env`. Restart the app after configuring a provider. Its button
appears on both login and signup once its client ID and secret are set.

#### Google Form trigger

Set `GOOGLE_FORM_WEBHOOK_SECRET` to a random value on the app server. For a
local tunnel, configure the ngrok CLI, set `NGROK_URL` to its HTTPS URL, and
run `npm run ngrok:dev` alongside the app and Inngest Dev Server.
For a deployed app, open the editor at the public HTTPS URL or set
`NEXT_PUBLIC_APP_URL` to that URL on the app server.

Apply the pending Prisma migration with
`npx prisma migrate deploy --config prisma7.config.ts` and regenerate the
client with `npx prisma generate --config prisma7.config.ts`. Then save a
workflow with a Google Form trigger and copy the Apps Script from its settings.

#### Stripe Event trigger

Apply the pending Prisma migration and regenerate the client using the commands
above. Save a workflow with a Stripe Event trigger and copy its webhook URL from
the node settings. Add that public HTTPS URL as a webhook endpoint in Stripe and
select the events to receive. Set the endpoint's signing secret on the app server:

```dotenv
STRIPE_WEBHOOK_SECRETS='{"your-workflow-id":"whsec_your_endpoint_secret"}'
```

Use a distinct endpoint and signing secret for each workflow. For local testing,
you can use the existing ngrok setup to give Stripe a public HTTPS URL.

#### AI execution nodes

Apply the Prisma migration before saving workflows that use AI nodes. Set
`GOOGLE_GENERATIVE_AI_API_KEY` for Gemini, `OPENAI_API_KEY` for OpenAI, or
`ANTHROPIC_API_KEY` for Anthropic in the app server environment. Set only the
keys for the providers you use. In Docker Compose, use `.env.docker`.

Both prompt fields can use workflow variables. If a node uses the variable name
`summary`, later nodes can read its output with `{{summary.text}}`.

#### Saved provider credentials

After applying the credentials migration, set `CREDENTIAL_ENCRYPTION_KEY` to
a 64-character hexadecimal key on the app server. Generate it once with
`node -p "require('node:crypto').randomBytes(32).toString('hex')"` and keep the
same key across app instances and restarts so existing credentials remain readable.
For Docker Compose, set it in `.env.docker`.

The server encrypts keys and webhook URLs before storing them. Run
`npm run test:credentials` to check compatibility with existing saved credentials.

Create an API key entry on the **Credentials** page, then select it in the
matching AI node's settings. Existing nodes can continue using the server's
provider API keys. To rotate a saved API key, edit the credential and enter a
replacement key.

#### Discord and Slack message nodes

Apply the Discord and Slack Prisma migration, then save each destination's HTTPS
webhook URL on the **Credentials** page. The app uses the same
`CREDENTIAL_ENCRYPTION_KEY` as saved AI credentials. Select the webhook from the
matching node, enter a message template, and save the workflow.

Slack incoming webhooks receive the message as `text`. Slack Workflow Builder
webhooks receive it as `content`, so configure a text variable with that name.
Discord supports a bot username override and sends up to 2,000 characters.
If a node uses the variable name `notification`, later nodes can reference the
sent text with `{{notification.messageContent}}`.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
