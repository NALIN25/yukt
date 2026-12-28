# Setting up Yukt

## 1. Supabase

1. Run the files in `supabase/migrations` in order, each as its own query, in the SQL editor (or `supabase db push`).
2. **Authentication > URL Configuration:** set the Site URL to your Netlify address and add `https://YOUR-SITE/**` to the redirect URLs. Without this, the links in sign-up and password emails open the wrong page.
3. For more than a handful of sign-ups a day, add your own email sender under **Authentication > Emails > SMTP**. Supabase's built-in sender is only for testing.

## 2. Netlify

Connect the GitHub repository. `netlify.toml` already holds the build settings. Then set these under **Project configuration > Environment variables**:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `YUKT_SERVER_SECRET` | A long random text, for example from `openssl rand -hex 32`. Mark it as secret |

Tell the database about the server secret by saving its SHA-256 (never the secret itself):

```sh
printf %s "YOUR_SECRET" | shasum -a 256
```

```sql
INSERT INTO private.server_secret (sha256) VALUES ('THE_HASH')
  ON CONFLICT (id) DO UPDATE SET sha256 = EXCLUDED.sha256;
```

## 3. AI

On Netlify, AI works through the AI Gateway after the first production deploy, and uses your Netlify credits. To use your own Anthropic account instead, set `ANTHROPIC_API_KEY`. `AI_MODEL` changes the model (default `claude-opus-5-6`). Each person gets 25 requests a day; change that in the `use_ai_credit` database function.

## 4. Automatic numbers from the platforms

Without these keys people type in their numbers. Each platform shows a **Connect** button once its variables are set and the site is deployed again.

### Instagram and Facebook with one Meta login (recommended)

1. At [developers.facebook.com/apps](https://developers.facebook.com/apps) create an app owned by your business portfolio, with the use case **Manage messaging & content on Instagram**.
2. Open **Customize > API setup with Unified login** and create a configuration. Include `instagram_basic`, `instagram_manage_insights`, `instagram_manage_comments`, `pages_show_list`, `pages_read_engagement` and `read_insights`. Copy its configuration ID.
3. Add the redirect address `https://YOUR-SITE/api/connect/meta/callback`.
4. In Netlify set `META_APP_ID`, `META_APP_SECRET` (mark it as secret), `META_CONFIG_ID`, and `META_VERIFY_TOKEN` (any long random text).
5. Deploy again. Then add the webhook address `https://YOUR-SITE/api/meta/events` in the Meta app with the same verify token, and subscribe to `comments` and `mentions`.
6. People with a role on the Meta app can connect now. For everyone else, complete Business verification and App Review, then switch the app to Live.

Numbers refresh every hour, when someone opens Yukt, and when Meta reports a new comment or mention. Meta does not send view counts live.

### Each platform on its own

| Platform | Create an app at | Variables | Redirect address |
| --- | --- | --- | --- |
| YouTube | console.cloud.google.com, with the YouTube Data and YouTube Analytics APIs switched on | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `https://YOUR-SITE/api/connect/youtube/callback` |
| Instagram | developers.facebook.com, Instagram API with Instagram login | `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | `https://YOUR-SITE/api/connect/instagram/callback` |
| Facebook Pages | developers.facebook.com, Facebook Login | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | `https://YOUR-SITE/api/connect/facebook/callback` |

Until Google and Meta have reviewed your apps, only test users you add there can connect. Instagram needs a professional (creator or business) account.

## 5. Daily reminders

`netlify/functions/daily.mts` runs at 8 AM India time and needs only `YUKT_SERVER_SECRET`. Each person chooses their reminders on the Automations page.
