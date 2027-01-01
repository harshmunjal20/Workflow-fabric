# Workflow Fabric

Workflow Fabric is a visual, event-driven workflow automation app. Build a workflow by connecting a trigger to actions, conditions, and loops. Use it to receive events, transform data, call APIs, generate text, send notifications, and append spreadsheet rows.

## Run locally

The Docker Compose stack includes the Next.js app, PostgreSQL, the Inngest Dev Server, Prometheus, and Grafana. It applies the checked-in Prisma migrations before starting the app.

1. Copy [`.env.docker.example`](.env.docker.example) to `.env.docker`.
2. Set `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, and `GRAFANA_ADMIN_PASSWORD` to three distinct random values. Run this command once for each value.

   ```sh
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

3. Build and start the stack.

   ```sh
   docker compose --env-file .env.docker up -d --build --wait
   docker compose --env-file .env.docker ps
   ```

| Service | Local address |
| --- | --- |
| Workflow Fabric | [localhost:3100](http://localhost:3100) |
| Inngest Dev Server | [localhost:8290](http://localhost:8290) |
| Grafana | [Workflow Fabric dashboard](http://localhost:3101/d/workflow-fabric/workflow-fabric) |

Sign in to Grafana as `admin` with `GRAFANA_ADMIN_PASSWORD`. Allow at least one 15-second Prometheus scrape interval for data to appear. Run `docker compose --env-file .env.docker down` to stop the stack. PostgreSQL, Grafana, and Prometheus data persist in named volumes.

### Run Next.js directly

With Node.js 22, a running PostgreSQL instance, and npm, create a local `.env` with `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3000`, and `INNGEST_DEV=1`. Add the optional settings for the integrations you use.

```sh
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

In a second terminal, run `npm run inngest:dev`. The app serves its Inngest functions at `/api/inngest`. Open [localhost:3000](http://localhost:3000) to use the editor.

## Build your first workflow

1. Sign up, open **Workflows**, and create a workflow.
2. Add **Trigger manually** and connect it to a **Filter**.
3. Set the Filter to check whether a field named `approved` exists. Save the workflow and use the manual trigger to run it. This example stops at the Filter because a manual run starts without an `approved` field.
4. Open **Executions** to view the run and its stop reason. To pass in data, use a **Webhook Trigger** and send a JSON body containing `approved`. Change the Filter field path to `webhook.body.approved`.

On the canvas, use the node picker to add steps and connect their handles in execution order. Open a node’s settings to change its inputs or output variable. Save the workflow before using an external or scheduled trigger.

## Trigger nodes

| Node | What it does |
| --- | --- |
| **Trigger manually** | Starts a saved workflow from the editor. Use it while building or testing a flow. |
| **Webhook Trigger** | Starts a workflow on an authenticated JSON POST. The request body becomes `webhook.body`. |
| **Schedule Trigger** | Runs a workflow daily or weekly at a chosen time and time zone. Inngest checks for due schedules once a minute. The run receives `schedule.scheduledAt` and `schedule.timeZone`. |
| **Google Form** | Starts a workflow when the generated Google Apps Script forwards a form submission. Submission data is available under `googleForm`. |
| **Stripe Event** | Starts a workflow when Stripe sends an event with a valid endpoint signature. Event data is available under `stripe`. |

### Connect a webhook sender

Save a workflow with a **Webhook Trigger**, reopen the node settings, and copy its URL and bearer token. Send a JSON POST with `Authorization: Bearer <token>` and `Content-Type: application/json`. The endpoint accepts up to 128 KiB and returns HTTP 202 when it queues the run. For repeated deliveries of the same event, reuse the same optional `Idempotency-Key` so they share an Inngest event ID.

Set `WEBHOOK_TRIGGER_SECRET` to use a dedicated token secret. The app falls back to `BETTER_AUTH_SECRET` when it is unset. Use a reachable HTTPS app URL for external senders.

### Connect Google Forms or Stripe

- **Google Forms** requires `GOOGLE_FORM_WEBHOOK_SECRET`. Save the workflow, open its Google Form node, and copy the generated Apps Script into your form’s script project. Follow the node’s instructions to configure the form-submit trigger.
- **Stripe** requires a webhook endpoint per workflow. Save the workflow and copy the Stripe node’s URL into Stripe’s webhook settings. Select the event types to receive, then set `STRIPE_WEBHOOK_SECRETS` to a JSON object mapping workflow IDs to their endpoint signing secrets, for example `{"your-workflow-id":"whsec_example"}`.

For providers calling a local instance, use a public HTTPS tunnel. The repository includes `npm run ngrok:dev` for local development with the ngrok CLI and `NGROK_URL` configured. Set `NEXT_PUBLIC_APP_URL` when generated webhook URLs need to use a public app origin.

## Workflow logic and data

| Node | What it does |
| --- | --- |
| **HTTP Request** | Calls an HTTP or HTTPS endpoint using GET, POST, PUT, PATCH, or DELETE. It exposes the response status and body under `httpResponse`, or under a named output such as `lookup.httpResponse.data`. |
| **Set Fields** | Renders a template into a JSON object and saves it under a named output. Use it to pick, rename, or combine values for later steps. |
| **Filter** | Checks a field for existence, equality, inequality, a numeric comparison, or text containment. If the condition fails, the run stops and its history records the reason. |
| **If/Else** | Evaluates the same conditions as Filter and follows either the **True** or **False** output. Use it when both outcomes have their own steps. |
| **Loop / For Each** | Runs the **Each Item** path sequentially for each element of an array, then follows **Done** once. Each loop supports up to 25 items and has separate paths for repeated and post-loop steps. Chain loops using **Done**. |

### Pass outputs between steps

Text inputs that support templates can read values with expressions such as `{{summary.text}}`. In JSON templates, use the `json` helper to preserve types and escaping, for example `{"amount": {{json webhook.body.amount}}}`. Filter, If/Else, and Loop use plain paths such as `webhook.body.amount` in their field settings.

For example, set a Loop’s array field to `webhook.body.items`. Put repeated actions on **Each Item** and read the current value with `{{loop.item}}` or its zero-based index with `{{loop.index}}`. Put the final action on **Done**. With the default output name, `loopResults.count` holds the number of items processed and `loopResults.items` contains the per-item results. An empty array skips **Each Item** and proceeds to **Done**.

## Integration nodes

| Node | What it does | Setup |
| --- | --- | --- |
| **Gemini** | Generates text with Google Gemini. | Saved Gemini API key or `GOOGLE_GENERATIVE_AI_API_KEY`. |
| **OpenAI** | Generates text with an OpenAI model. | Saved OpenAI API key or `OPENAI_API_KEY`. |
| **Anthropic** | Generates text with an Anthropic model. | Saved Anthropic API key or `ANTHROPIC_API_KEY`. |
| **Sarvam** | Generates text with a Sarvam model. | Saved Sarvam API key or `SARVAM_API_KEY`. |
| **Groq** | Generates text through Groq. | Saved Groq API key or `GROQ_API_KEY`. |
| **Discord** | Sends a templated message to a Discord channel, with an optional username override. Discord messages are limited to 2,000 characters. | Saved Discord webhook URL. |
| **Slack** | Sends a templated message through a Slack webhook. | Saved Slack webhook URL. Incoming webhooks receive `text`. For Workflow Builder webhooks, configure the receiving text variable as `content`. |
| **Google Sheets** | Appends one row to a spreadsheet. The node returns the updated range. | Saved Google service account JSON, with Editor access to the target spreadsheet. Enable the Google Sheets API in the service account’s Cloud project. |

The AI nodes accept system and user prompts with workflow variables. For a node named `summary` in the output variable field, read the generated text as `{{summary.text}}`. Discord and Slack expose the sent message as `messageContent` under the selected output variable.

In Google Sheets, enter the spreadsheet URL or ID, the table range, and a JSON array in column order, such as `["Payment", {{json webhook.body.amount}}]`. The app writes raw cell values. If the output variable is `sheets`, use `{{sheets.updatedRange}}` to reference the updated range.

## Accounts, credentials, and billing

- **Sign-in and ownership.** Better Auth provides email/password accounts. Workflow, credential, and execution pages are scoped to the signed-in owner.
- **GitHub and Google sign-in.** Set `BETTER_AUTH_URL` to the browser-facing origin. For GitHub, set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` and register `<BETTER_AUTH_URL>/api/auth/callback/github`. For Google, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and register `<BETTER_AUTH_URL>/api/auth/callback/google`.
- **Saved credentials.** Set `CREDENTIAL_ENCRYPTION_KEY` to a stable 64-character hexadecimal value before using the **Credentials** page. Use the random-value command above to generate it. Keep it consistent across app instances and restarts so existing credentials remain readable. Select the saved credential in the matching node’s settings. Run `npm run test:credentials` to check encryption compatibility.
- **Free access.** Signed-in users can create and run workflows for free. The credential creation trial starts at signup or January 1, 2027 at 08:40 UTC, whichever is later. Existing credentials remain usable.
- **Billing.** Configure `POLAR_ACCESS_TOKEN` and `POLAR_SUCCESS_URL` to enable the Polar sandbox integration for checkout, subscription checks when adding credentials after the 30-day trial, and the customer portal.

Use `.env.docker` for Compose and `.env` when running Next.js directly. Restart the app after changing server settings. The built-in manual, schedule, and logic nodes require no third-party API keys.

## Execution history and monitoring

On the canvas, live updates report whether a node is running, succeeded, failed, or was skipped. **Executions** shows saved run status, timing, output, failure messages, and Filter stop reasons. Inngest records durable step checkpoints and exposes execution traces in its Dev Server. A repeated event ID uses the existing execution record.

The [Grafana dashboard](http://localhost:3101/d/workflow-fabric/workflow-fabric) tracks app and PostgreSQL probes, scrape status, and Node.js CPU, memory, and uptime. The app also exposes `/api/health` and `/api/metrics`.

### Local benchmark

The Docker benchmark used Manual Trigger and Filter workflows plus a separate five-item Loop workload. It measured the interval from event submission to the saved completion timestamp.

| Check | Observed result |
| --- | --- |
| Valid runs completed with expected output | 1,110 of 1,110 |
| Largest burst | 120 overlapping execution windows across 50 workflow definitions |
| 30 runs submitted serially | 0.39 runs/s, 2.49 s p95 |
| Same 30 runs submitted together | 3.82 runs/s, 7.80 s p95 |
| Five-item Loop workload | 25 of 25 passed, 10.48 s p95 |

These measurements cover local orchestration with no live third-party calls. The first warm-up exposed a nested Inngest status step, which was fixed before the measured runs. Set Fields encountered a template-rendering error in the Docker build and was excluded. The serial and batch numbers compare submission patterns on the same build.

## Project layout

| Directory | Responsibility |
| --- | --- |
| [`src/app`](src/app) | Next.js pages, API routes, and webhook endpoints |
| [`src/features`](src/features) | Workflow editor, node settings and executors, credentials, and run history |
| [`src/inngest`](src/inngest) | Workflow events, graph runner, and scheduled dispatch |
| [`prisma`](prisma) | PostgreSQL schema and migrations |
| [`observability`](observability) | Prometheus configuration and Grafana dashboard |

The stack uses TypeScript, Next.js, React Flow, tRPC, Prisma, PostgreSQL, Inngest, Better Auth, Docker Compose, Prometheus, and Grafana.
