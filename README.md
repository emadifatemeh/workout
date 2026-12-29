# Workout

A training log that installs on the phone: his own exercises, a week with his own day names, records and next week's targets, plus sleep, food, vitamin D, water and a streak grid.

It runs on one Cloudflare Worker. The pages are static files in `public/`, the API is `src/worker.js`, and the data lives in a D1 database. The phone keeps a copy so the app also works without a connection and sends the changes later.

## Put it online

You need Node.js 22 or newer and a Cloudflare account. The free plan is enough to start.

1. Clone this repository, or fork it first if you want your own copy on GitHub.
2. In the project folder:

   ```
   npm install
   npx wrangler login
   npx wrangler d1 create workout --binding DB --update-config false
   ```

   The last command prints a `database_id`. Copy it into `wrangler.jsonc` in place of `PUT-YOUR-DATABASE-ID-HERE`.
3. Create the tables and publish:

   ```
   npm run deploy
   ```

   It prints the address of your app.
4. Choose the password that opens the app (at least 8 characters, a long one is better):

   ```
   npx wrangler secret put APP_PASSWORD
   ```

   Until you do this, the app says that no password has been set. Changing it later signs every device out.
5. Open the address on your phone and sign in. On iPhone use Safari, Share, Add to Home Screen. On Android use Chrome, menu, Install app.

After changing the code, run `npm run deploy` again. Phones pick up the new version the next time the app is opened twice.

## Work on it

Put `APP_PASSWORD="something-local"` in a file named `.dev.vars`, then:

```
npm run dev
npm test
```

`node test/api.mjs` and `node test/e2e.mjs` test a running local copy (set `BASE` and `APP_PASSWORD`). The second one needs Chrome and an empty local database.

Fonts: Vazirmatn and Lalezar, SIL Open Font License.
