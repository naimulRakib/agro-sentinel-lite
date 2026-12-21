# Testing the API

How to check that every API call works: first automatically, then by hand in Swagger UI or with curl.
The calls themselves are described in [API.md](API.md) and in the spec ([openapi.yaml](openapi.yaml)).

## 1. Automatic checks (about 2 minutes)

Run these from the app folder ([agro-sentinel-lite](https://github.com/naimulRakib/agro-sentinel-lite)) after any change to a route:

```bash
npm run build        # the checks run against the production build
npm run api-check    # every documented call, checked against the spec
npm run smoke        # behaviour: privacy, roles, labelling, partner feed and more
npm test             # unit tests, including "every route is in the spec"
```

Each check starts its own server on its own throwaway database and deletes it afterwards, so your data is never touched and no AI service is called.

| Check | What it proves |
|---|---|
| `npm run api-check` | All 35 documented operations succeed with their documented status. Each answer has the documented content type and JSON shape. All 30 protected operations answer `401` without a sign-in or key. The run fails if a documented call was never checked. |
| `npm run smoke` | 159 end-to-end checks. These cover who can see what, blind labelling, partner keys and licensed districts, and that exports carry no names or coordinates. They also check that deleting a scan or account removes it. |
| `npm test` | The engine and services. It also fails if a route is added under `app/api` without being added to the spec. |

A good `api-check` run ends with:

```
api-check: 88/88 calls as documented; 35/35 operations succeeded; 30/30 protected operations refuse a signed-out call
```

A `FAIL` line names the call, what was expected and what came back. Either the route is wrong, or the spec in `lib/openapi.ts` is. Fix whichever is wrong, then run `npm run openapi` to refresh the docs.

## 2. By hand in Swagger UI

### Use a demo copy, not your real database

Every call writes to the database of the server it runs on. Start a separate copy with fresh demo data:

```bash
npm run build
DATABASE_URL=file:./manual.db npm run db:setup            # fresh database with the demo accounts
DATABASE_URL=file:./manual.db UPLOAD_DIR=uploads-manual npx next start -p 3100
```

Open `http://localhost:3100/api-docs`. When you are done, stop the server (Ctrl+C) and delete `prisma/manual.db` and `uploads-manual/`.

### Sign in

1. Open **Auth → POST /api/auth/login**, then **Try it out**. The demo login is already filled in.
2. Press **Execute**. Expect `200` and `{"role":"farmer"}`.
3. The browser now holds the session cookie, and every other call on the page runs as that user.

To switch role, run login again with another account. The password is `12345678` for all of them:

| Account | Role | Use it for |
|---|---|---|
| `farmer1@gmail.com` | farmer | plots, scans, surveys, sprays, water, lab results, assistant, account |
| `officer1@gmail.com` | officer (Gazipur) | labelling shared scans, approving field reports, field reports CSV |
| `field1@gmail.com` | field worker (Gazipur) | filing field reports, labelling shared scans |
| `dealer1@gmail.com` | dealer | partner keys, area export CSV |
| `admin1@gmail.com` | admin | staff accounts, plus everything a dealer can do |

For **partner calls** (`/api/partner/feed`, `/api/mcp`):
1. As the dealer, run `POST /api/partner/keys` and copy the `key` it returns. It is shown only once.
2. Press **Authorize** at the top of the page and paste the key under `partnerKey`.

### Checklist

Work down the list. The "IDs" column says where to get the ID that a later call needs.

| # | Sign in as | Call | Send | Expect | IDs |
|---|---|---|---|---|---|
| 1 | nobody | `GET /api/health` | nothing | `200 {"ok":true}` | |
| 2 | nobody | `GET /api/farms` | nothing | `401 {"error":"unauthorised"}` | |
| 3 | farmer | `POST /api/auth/login` | demo login | `200 {"role":"farmer"}` | |
| 4 | farmer | `GET /api/farms` | nothing | `200`, a list of plots | copy a Gazipur plot's `id` (**plotId**) |
| 5 | farmer | `POST /api/farms` | the example body | `201`, the new plot | copy its `id` (**newPlotId**) |
| 6 | farmer | `PATCH /api/farms/{id}` | **newPlotId**, `{"name":"Renamed","irrigationSource":"rain"}` | `200 {"ok":true}` | |
| 7 | farmer | `POST /api/scans` | `farmId` = **plotId**, `consentShare` = `on`, `image` = any leaf photo (e.g. `public/demo_abiotic_leaf.jpg`) | `201 {"id":…}` | copy it (**scanId**) |
| 8 | farmer | `GET /api/scans/{id}/image` | **scanId** | `200`, the photo | |
| 9 | farmer | `GET /api/scans/{id}/report` | **scanId** | `200`, a PDF download | |
| 10 | farmer | `POST /api/scans/{id}/outcome` | **scanId**, `{"cause":"abiotic"}` | `200 {"ok":true}` | |
| 11 | farmer | `POST /api/surveys` | `{"farmId":"<plotId>","smokeSeen":true}` | `200 {"weekIso":…}` | |
| 12 | farmer | `POST /api/sprays` | `{"farmId":"<plotId>"}` | `201 {"ok":true}` | |
| 13 | farmer | `POST /api/water-reports` | `{"farmId":"<plotId>","source":"canal","fishKill":true}` | `201 {"ok":true}` | |
| 14 | farmer | `POST /api/lab-results` | `{"farmId":"<plotId>","takenOn":"2026-12-01","arsenic":0.2}` | `201 {"ok":true}` | |
| 15 | farmer | `GET /api/account/export` | nothing | `200`, all your data as JSON | find the lab result's `id` |
| 16 | farmer | `DELETE /api/lab-results/{id}` | that `id` | `200 {"ok":true}` | |
| 17 | farmer | `POST /api/agent` | `{"farmId":"<plotId>","question":"Is it safe to spray?"}` | `200 {"answer":…}` (without an AI key, a plain fallback answer) | |
| 18 | farmer | `GET /api/dealer/export` | nothing | `403 {"error":"forbidden"}` (wrong role) | |
| 19 | officer | `POST /api/scans/{id}/verify` | **scanId**, `{"cause":"abiotic","method":"lab_test"}` | `200`; the app's own verdict is revealed only after labelling | |
| 20 | field worker | `POST /api/field-reports` | `clientId` any text, `category` = `smoke_air`, `severity` = `3`, `lat` = `23.99`, `lng` = `90.42`, optional `image` | `201 {"id":…}` | copy it (**reportId**) |
| 21 | field worker | `GET /api/field-reports/{id}/image` | **reportId** (if a photo was sent) | `200`, the photo | |
| 22 | officer | `PATCH /api/field-reports/{id}` | **reportId**, `{"status":"verified"}` | `200 {"ok":true}` | |
| 23 | officer | `GET /api/field-reports` | nothing | `200`, a CSV download | |
| 24 | dealer | `POST /api/partner/keys` | the example body | `201 {"id":…,"key":"as_…"}` | copy both (**keyId**, **key**) |
| 25 | dealer | `GET /api/dealer/export` | nothing | `200`, a CSV download | |
| 26 | partner key | `GET /api/partner/feed` | **key** under Authorize; `days=30` | `200`, rows with hashed plot IDs and no names or coordinates | |
| 27 | partner key | `GET /api/partner/feed` | `format=csv` | `200`, CSV | |
| 28 | partner key | `POST /api/mcp` | the example body (`tools/list`) | `200`, two tools | |
| 29 | dealer | `DELETE /api/partner/keys/{id}` | **keyId** | `200`; the feed now answers `401` for that key | |
| 30 | admin | `GET /api/admin/team` | nothing | `200 {"staff":[…]}` | |
| 31 | admin | `POST /api/admin/team` | the example body | `201 {"id":…}`; sending it again gives `409` | copy it (**staffId**) |
| 32 | admin | `PATCH /api/admin/team/{id}` | **staffId**, `{"active":false}` | `200`; that account can no longer sign in (`403`) | |
| 33 | farmer | `DELETE /api/scans/{id}` | **scanId** | `200`; its photo now answers `404` | |
| 34 | farmer | `DELETE /api/farms/{id}` | **newPlotId** | `200 {"ok":true}` | |
| 35 | new user | `POST /api/auth/signup`, then `DELETE /api/account` | sign up any email, then `{"password":"12345678"}` | `201`, then `200`; that login now fails | |
| 36 | anyone | `POST /api/auth/logout` | nothing | `303` redirect to `/`; later calls answer `401` | |
| 37 | nobody | `GET /api/openapi` | nothing | `200`, the spec | |

Also try a few refusals. Each should answer with the code shown and `{"error":"<code>"}`:
- another farmer's plot or scan: `404`
- a wrong role: `403`
- missing or invalid fields: `400`
- a text file uploaded as a photo: `415`
- more than 10 scans in 10 minutes: `429`

## 3. With curl

The same calls work from a terminal. A cookie jar file keeps the session between calls:

```bash
B=http://localhost:3100
curl -s -c jar.txt -H 'Content-Type: application/json' \
  -d '{"email":"farmer1@gmail.com","password":"12345678"}' $B/api/auth/login      # {"role":"farmer"}
curl -s -b jar.txt $B/api/farms                                                  # your plots
curl -s -b jar.txt -F farmId=<plotId> -F consentShare=on \
  -F image=@public/demo_abiotic_leaf.jpg $B/api/scans                            # {"id":"…"}
curl -s -b jar.txt -o report.pdf -w '%{http_code}\n' $B/api/scans/<scanId>/report  # 200
curl -s -o /dev/null -w '%{http_code}\n' $B/api/farms                            # 401 without the cookie
curl -s -H 'x-api-key: <key>' "$B/api/partner/feed?days=30"                      # partner feed
```

Add `-i` to any call to see the status line and headers.

## If something fails

| You see | Usually means |
|---|---|
| `401 unauthorised` | Not signed in, the cookie went to another host or port, or the partner key is wrong or revoked. |
| `403 forbidden` | Signed in with the wrong role for this call. See the table of accounts above. |
| `404 not_found` | The ID doesn't exist, or it belongs to someone else. Copy a fresh ID from a list call. |
| `400 invalid` | A field is missing or out of range. The rules are in [API.md](API.md) and under *Schema* in Swagger. |
| `429 rate` | Too many calls. Wait 10 minutes, or start a fresh demo copy. |
| Swagger shows `Failed to fetch` | The server stopped, or the page was opened from another host than the API. |
| The static docs site has no *Try it out* | That is on purpose: it has no backend. Use `/api-docs` on a running app. |
