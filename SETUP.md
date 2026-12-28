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

Optional. Without these keys people type in their numbers. Each platform shows a **Connect** button once its two variables are set and the site is deployed again.

| Platform | Create an app at | Variables | Redirect address |
| --- | --- | --- | --- |
| YouTube | console.cloud.google.com, with the YouTube Data and YouTube Analytics APIs switched on | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `https://YOUR-SITE/api/connect/youtube/callback` |
| Instagram | developers.facebook.com, Instagram API with Instagram login | `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | `https://YOUR-SITE/api/connect/instagram/callback` |
| Facebook Pages | developers.facebook.com, Facebook Login | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | `https://YOUR-SITE/api/connect/facebook/callback` |

Until Google and Meta have reviewed your apps, only test users you add there can connect. Instagram needs a professional (creator or business) account.
