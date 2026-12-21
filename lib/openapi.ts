import { z } from 'zod'
import { loginSchema, signupSchema } from './auth/validation'
import { BUYER_TYPES } from './engine/feed'
import { DISTRICTS, farmSchema, farmUpdateSchema, labResultSchema, surveySchema } from './services/farmSchema'
import { CATEGORIES, fieldReportSchema } from './services/fieldSchema'
import { CAUSES, METHODS } from './services/labels'

type Json = Record<string, unknown>

/** Request bodies come from the same Zod schemas the routes validate with, so the docs cannot drift from them. */
function body(schema: z.ZodType, patch: Record<string, Json> = {}): Json {
  const out = z.toJSONSchema(schema, { io: 'output', unrepresentable: 'any' }) as Json
  delete out.$schema
  const properties = { ...(out.properties as Record<string, Json>), ...patch }
  return { ...out, properties }
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const json = (schema: Json, example?: unknown) => ({ 'application/json': { schema, ...(example === undefined ? {} : { example }) } })
const errors = (...codes: number[]) => Object.fromEntries(codes.map((c) => [String(c), { $ref: `#/components/responses/E${c}` }]))
const ok = (status = 200, description = 'Done') => ({ [status]: { description, content: json(ref('Ok')) } })
const idParam = (what: string) => ({ name: 'id', in: 'path', required: true, description: `${what} id`, schema: { type: 'string' } })
const signedIn = [{ cookieAuth: [] }]

const staffSchema = {
  type: 'object',
  required: ['email', 'name', 'role', 'district', 'password'],
  properties: {
    email: { type: 'string', format: 'email' }, name: { type: 'string', minLength: 2, maxLength: 80 },
    role: { type: 'string', enum: ['field', 'officer'] }, district: { type: 'string', enum: DISTRICTS },
    password: { type: 'string', minLength: 8, maxLength: 200 },
  },
}

export function openApiSpec(): Json {
  return finish({
    openapi: '3.1.0',
    info: {
      title: 'AgroSentinel API',
      version: '0.2.0',
      license: { name: 'MIT', identifier: 'MIT' },
      description: [
        'The HTTP API behind the AgroSentinel app: plots, leaf scans, surveys, officer labels and the partner feed.',
        '',
        '**Signing in from this page.** Most calls need the `as_session` cookie. Open `POST /api/auth/login`, press *Try it out* and send one of the demo logins (password `12345678`): `farmer1@gmail.com`, `dealer1@gmail.com`, `officer1@gmail.com`, `field1@gmail.com`, `admin1@gmail.com`. The browser keeps the cookie, and later calls on this page are signed in as that user. `POST /api/auth/logout` ends it.',
        '',
        '**Partner calls** (`/api/partner/feed`, `/api/mcp`) take a key in the `x-api-key` header instead. A dealer creates one with `POST /api/partner/keys`; it is shown once. Use *Authorize* to paste it.',
        '',
        'Errors are `{ "error": "<code>" }`. Calls write to the database this page is served from: use a demo copy.',
      ].join('\n'),
    },
    servers: [{ url: '/', description: 'This server' }],
    tags: [
      { name: 'Auth', description: 'Session cookie sign-in for the app and this page.' }, { name: 'Plots', description: "A farmer's registered plots: location, water source and soil." }, { name: 'Scans', description: 'A leaf photo in, a verdict out. The engine scores disease, smoke or chemical injury and heavy metal on every scan.' },
      { name: 'Farm records', description: 'Weekly survey, sprays, water and lab results: the evidence a scan reads besides the photo.' },
      { name: 'Officers and field staff', description: 'Blind labels: the officer picks a cause before the app shows its own.' },
      { name: 'Partners', description: 'Anonymised data for dealers, NGOs, government and insurers. No names, phones or places.' },
      { name: 'Account', description: 'Export or delete your own data.' }, { name: 'Admin', description: 'Staff accounts for officers and field workers.' }, { name: 'System', description: 'Health check and this document.' },
    ],
    paths: {
      '/api/auth/login': { post: { tags: ['Auth'], summary: 'Sign in; sets the session cookie', requestBody: { required: true, content: json(body(loginSchema), { email: 'farmer1@gmail.com', password: '12345678' }) }, responses: { 200: { description: 'Signed in', content: json(ref('Role')) }, ...errors(400, 401, 403, 429) } } },
      '/api/auth/signup': { post: { tags: ['Auth'], summary: 'Create a farmer account and sign in', requestBody: { required: true, content: json(body(signupSchema)) }, responses: { 201: { description: 'Created', content: json(ref('Role')) }, ...errors(400, 409, 429) } } },
      '/api/auth/logout': { post: { tags: ['Auth'], summary: 'Sign out; clears the cookie', responses: { 303: { description: 'Signed out; redirects to /' } } } },

      '/api/farms': {
        get: { tags: ['Plots'], summary: "List the signed-in farmer's plots", security: signedIn, responses: { 200: { description: 'Plots', content: json({ type: 'array', items: ref('Farm') }) }, ...errors(401) } },
        post: { tags: ['Plots'], summary: 'Register a plot (at most 20)', security: signedIn, requestBody: { required: true, content: json(body(farmSchema), { name: 'North field', district: 'Gazipur', lat: 23.99, lng: 90.42, areaDecimal: 33, irrigationSource: 'canal', canalContaminated: false, neighbourSameProblem: false }) }, responses: { 201: { description: 'Created', content: json(ref('Farm')) }, ...errors(400, 401, 409) } },
      },
      '/api/farms/{id}': {
        patch: { tags: ['Plots'], summary: 'Edit a plot. Location and district are fixed once registered', security: signedIn, parameters: [idParam('Plot')], requestBody: { required: true, content: json(body(farmUpdateSchema)) }, responses: { ...ok(), ...errors(400, 401, 404) } },
        delete: { tags: ['Plots'], summary: 'Delete a plot, its scans and their photos', security: signedIn, parameters: [idParam('Plot')], responses: { ...ok(), ...errors(401, 404) } },
      },

      '/api/scans': {
        post: {
          tags: ['Scans'], summary: 'Scan a leaf photo on a plot', security: signedIn,
          description: 'Runs the whole pipeline: photo features from the vision model, 7 days of real wind through the plume model, mapped sources, water, survey and lab evidence, then the rules engine. Answers within about 50 s; when the evidence conflicts the verdict is "not sure". Open the result at `/scan/{id}`. At most 10 scans per 10 minutes.',
          requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['farmId', 'image'], properties: {
            farmId: { type: 'string', description: 'One of your plots (GET /api/farms)' },
            image: { type: 'string', format: 'binary', description: 'JPEG, PNG or WebP leaf photo' },
            consentShare: { type: 'string', enum: ['on'], description: 'Send "on" to share this scan, anonymised, with officers and partners' },
            sudden: { type: 'string', enum: ['yes', 'no'], description: 'Did the damage appear suddenly?' },
            spreading: { type: 'string', enum: ['yes', 'no'], description: 'Is it spreading to other plants?' },
          } } } } },
          responses: { 201: { description: 'Scanned', content: json({ type: 'object', properties: { id: { type: 'string' } } }) }, ...errors(400, 401, 404, 413, 415, 429) },
        },
      },
      '/api/scans/{id}': { delete: { tags: ['Scans'], summary: 'Delete one of your scans', security: signedIn, parameters: [idParam('Scan')], responses: { ...ok(), ...errors(401, 404) } } },
      '/api/scans/{id}/image': { get: { tags: ['Scans'], summary: 'The scan photo (owner, or an officer in that district)', security: signedIn, parameters: [idParam('Scan')], responses: { 200: { description: 'Image', content: { 'image/*': { schema: { type: 'string', format: 'binary' } } } }, ...errors(401, 404) } } },
      '/api/scans/{id}/report': { get: { tags: ['Scans'], summary: 'Evidence report PDF with a QR code anyone can verify at /verify/{hash}', security: signedIn, parameters: [idParam('Scan')], responses: { 200: { description: 'PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } }, ...errors(401, 404) } } },
      '/api/scans/{id}/outcome': { post: { tags: ['Scans'], summary: 'Farmer reports what the cause turned out to be', security: signedIn, parameters: [idParam('Scan')], requestBody: { required: true, content: json({ type: 'object', required: ['cause'], properties: { cause: { type: 'string', enum: ['biotic', 'abiotic', 'heavy_metal'] } } }) }, responses: { ...ok(), ...errors(400, 401, 404) } } },
      '/api/scans/{id}/verify': {
        post: {
          tags: ['Officers and field staff'], summary: "Officer's blind label; returns the app's answer only after it is saved", security: signedIn, parameters: [idParam('Scan')],
          description: 'Officer and field accounts only, for shared scans in their district. Labels measure the app; they never feed back into it as evidence.',
          requestBody: { required: true, content: json({ type: 'object', required: ['cause', 'method'], properties: { cause: { type: 'string', enum: CAUSES }, method: { type: 'string', enum: METHODS } } }, { cause: 'abiotic', method: 'field_visual' }) },
          responses: { 200: { description: 'Saved; the app\'s own answer', content: json({ type: 'object', properties: { ok: { type: 'boolean' }, app: { type: 'object' } } }) }, ...errors(400, 401, 403, 404) },
        },
      },

      '/api/surveys': { post: { tags: ['Farm records'], summary: "This week's survey for a plot (one per ISO week; resending replaces it)", security: signedIn, requestBody: { required: true, content: json(body(surveySchema)) }, responses: { 200: { description: 'Saved', content: json({ type: 'object', properties: { weekIso: { type: 'string', example: '2026-W52' } } }) }, ...errors(400, 401, 404) } } },
      '/api/sprays': { post: { tags: ['Farm records'], summary: 'Log a spray; shared sprays warn neighbours of drift, without names', security: signedIn, requestBody: { required: true, content: json({ type: 'object', required: ['farmId'], properties: { farmId: { type: 'string' }, product: { type: 'string', maxLength: 80 }, shared: { type: 'boolean', default: false } } }) }, responses: { ...ok(201, 'Logged'), ...errors(400, 401, 404, 409) } } },
      '/api/water-reports': { post: { tags: ['Farm records'], summary: 'Report a change in irrigation water', security: signedIn, requestBody: { required: true, content: json({ type: 'object', required: ['farmId', 'source'], properties: { farmId: { type: 'string' }, source: { type: 'string', enum: ['canal', 'river', 'pond', 'other'] }, colour: { type: 'boolean', default: false }, odour: { type: 'boolean', default: false }, fishKill: { type: 'boolean', default: false } } }) }, responses: { ...ok(201, 'Saved'), ...errors(400, 401, 404) } } },
      '/api/lab-results': { post: { tags: ['Farm records'], summary: 'Record a lab test of the irrigation water (mg/L; at least one metal)', security: signedIn, requestBody: { required: true, content: json(body(labResultSchema, { takenOn: { type: 'string', format: 'date' } }), { farmId: '<plot id>', takenOn: '2026-12-10', arsenic: 0.08 }) }, responses: { ...ok(201, 'Saved'), ...errors(400, 401, 404, 409) } } },
      '/api/lab-results/{id}': { delete: { tags: ['Farm records'], summary: 'Delete a lab result', security: signedIn, parameters: [idParam('Lab result')], responses: { ...ok(), ...errors(401, 404) } } },
      '/api/agent': { post: { tags: ['Farm records'], summary: 'Ask a question about a plot, in Bangla or English', description: 'The assistant reads the plot only through the app\'s own tools and never names a medicine or dose. Without a model key the answer is null.', security: signedIn, requestBody: { required: true, content: json({ type: 'object', required: ['farmId', 'question'], properties: { farmId: { type: 'string' }, question: { type: 'string', minLength: 2, maxLength: 300 } } }, { farmId: '<plot id>', question: 'ইটভাটার ধোঁয়ায় কি ধানের ক্ষতি হয়?' }) }, responses: { 200: { description: 'Answer', content: json({ type: 'object', properties: { answer: { type: ['string', 'null'] }, used: { type: 'array', items: { type: 'string' } } } }) }, ...errors(400, 401, 404, 429) } } },

      '/api/field-reports': {
        post: { tags: ['Officers and field staff'], summary: 'Field worker files an observation, with an optional photo', security: signedIn, description: 'Extra measurement fields depend on the category. Resending the same clientId returns the first report.', requestBody: { required: true, content: { 'multipart/form-data': { schema: { ...body(fieldReportSchema), properties: { ...(body(fieldReportSchema).properties as Json), category: { type: 'string', enum: CATEGORIES }, image: { type: 'string', format: 'binary' } } } } } }, responses: { 201: { description: 'Filed', content: json({ type: 'object', properties: { id: { type: 'string' } } }) }, ...errors(400, 401, 403, 409, 413, 415, 429) } },
        get: { tags: ['Officers and field staff'], summary: "CSV of the officer's district, without names", security: signedIn, responses: { 200: { description: 'CSV', content: { 'text/csv': { schema: { type: 'string' } } } }, ...errors(401, 403) } },
      },
      '/api/field-reports/{id}': { patch: { tags: ['Officers and field staff'], summary: 'Officer approves or rejects a field report', security: signedIn, parameters: [idParam('Field report')], requestBody: { required: true, content: json({ type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['verified', 'rejected'] } } }) }, responses: { ...ok(), ...errors(400, 401, 403, 404) } } },
      '/api/field-reports/{id}/image': { get: { tags: ['Officers and field staff'], summary: 'Photo attached to a field report', security: signedIn, parameters: [idParam('Field report')], responses: { 200: { description: 'Image', content: { 'image/*': { schema: { type: 'string', format: 'binary' } } } }, ...errors(401, 404) } } },

      '/api/partner/keys': { post: { tags: ['Partners'], summary: 'Dealer or admin issues a feed key for a partner organisation (shown once)', security: signedIn, requestBody: { required: true, content: json({ type: 'object', required: ['orgName', 'orgType'], properties: { orgName: { type: 'string', minLength: 2, maxLength: 80 }, orgType: { type: 'string', enum: BUYER_TYPES }, districts: { type: 'array', maxItems: 20, items: { type: 'string' }, description: 'Licensed districts; empty means all' } } }, { orgName: 'Demo NGO', orgType: 'ngo', districts: ['Gazipur'] }) }, responses: { 201: { description: 'Created. Copy the key now: only its hash is stored', content: json({ type: 'object', required: ['id', 'key'], properties: { id: { type: 'string', description: 'Use with DELETE /api/partner/keys/{id} to revoke' }, key: { type: 'string', pattern: '^as_', description: 'Send as the x-api-key header' } } }) }, ...errors(400, 401, 403, 429) } } },
      '/api/partner/keys/{id}': { delete: { tags: ['Partners'], summary: 'Revoke a partner key', security: signedIn, parameters: [idParam('Key')], responses: { ...ok(), ...errors(401, 404) } } },
      '/api/partner/feed': {
        get: {
          tags: ['Partners'], summary: 'Anonymised scan feed for a partner key', security: [{ partnerKey: [] }],
          description: 'Plot codes instead of names or places; every pull is logged. The key goes in the header, never the URL.',
          parameters: [
            { name: 'format', in: 'query', schema: { type: 'string', enum: ['json', 'csv'], default: 'json' } },
            { name: 'days', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 90, default: 30 } },
            { name: 'district', in: 'query', schema: { type: 'string' }, description: 'Must be one the key is licensed for' },
          ],
          responses: { 200: { description: 'Feed', content: { 'application/json': { schema: { type: 'object' } }, 'text/csv': { schema: { type: 'string' } } } }, ...errors(401, 403, 429) },
        },
      },
      '/api/mcp': { post: { tags: ['Partners'], summary: 'Model Context Protocol endpoint (JSON-RPC 2.0) for partner AI agents', security: [{ partnerKey: [] }, { partnerBearer: [] }], requestBody: { required: true, content: json({ type: 'object' }, { jsonrpc: '2.0', id: 1, method: 'tools/list' }) }, responses: { 200: { description: 'JSON-RPC response', content: json({ type: 'object' }) }, ...errors(400, 401, 413, 429) } } },
      '/api/dealer/export': { get: { tags: ['Partners'], summary: 'Dealer area export: last 30 days of shared scans as CSV, no names', security: signedIn, responses: { 200: { description: 'CSV', content: { 'text/csv': { schema: { type: 'string' } } } }, ...errors(401, 403) } } },

      '/api/account': { delete: { tags: ['Account'], summary: 'Delete your account and everything in it (asks for the password again)', security: signedIn, requestBody: { required: true, content: json({ type: 'object', required: ['password'], properties: { password: { type: 'string' } } }) }, responses: { ...ok(), ...errors(400, 401, 404, 429) } } },
      '/api/account/export': { get: { tags: ['Account'], summary: 'Download everything the app holds about you, as JSON', security: signedIn, responses: { 200: { description: 'Your data', content: json({ type: 'object' }) }, ...errors(401, 404) } } },

      '/api/admin/team': {
        get: { tags: ['Admin'], summary: 'List field and officer accounts (admin only)', description: 'Switched-off accounts last, newest first.', security: signedIn, responses: { 200: { description: 'Staff', content: json({ type: 'object', required: ['staff'], properties: { staff: { type: 'array', items: ref('Staff') } } }) }, ...errors(401, 403) } },
        post: { tags: ['Admin'], summary: 'Create a field worker or officer account (admin only)', description: 'The admin hands the password over in person. 409 means the email is already registered.', security: signedIn, requestBody: { required: true, content: json(staffSchema, { email: 'field2@gmail.com', name: 'Field Worker Two', role: 'field', district: 'Gazipur', password: '12345678' }) }, responses: { 201: { description: 'Created', content: json({ type: 'object', required: ['id'], properties: { id: { type: 'string' } } }) }, ...errors(400, 401, 403, 409) } },
      },
      '/api/admin/team/{id}': { patch: { tags: ['Admin'], summary: 'Switch a staff account on or off (admin only)', description: 'Switching off also ends that account\'s sessions. Only field and officer accounts can be switched.', security: signedIn, parameters: [idParam('User')], requestBody: { required: true, content: json({ type: 'object', required: ['active'], properties: { active: { type: 'boolean' } } }) }, responses: { ...ok(), ...errors(400, 401, 403, 404) } } },

      '/api/health': { get: { tags: ['System'], summary: 'Liveness: the server and its database answer', responses: { 200: { description: 'Up', content: json(ref('Ok')) }, 503: { description: 'Database unreachable', content: json({ type: 'object', properties: { ok: { const: false } } }) } } } },
      '/api/openapi': { get: { tags: ['System'], summary: 'This document', responses: { 200: { description: 'OpenAPI 3.1', content: json({ type: 'object' }) } } } },
    },
    components: {
      securitySchemes: {
        cookieAuth: { type: 'apiKey', in: 'cookie', name: 'as_session', description: 'Set by POST /api/auth/login. HttpOnly, so it cannot be typed here: sign in with that call instead.' },
        partnerKey: { type: 'apiKey', in: 'header', name: 'x-api-key', description: 'Partner feed key from POST /api/partner/keys' },
        partnerBearer: { type: 'http', scheme: 'bearer', description: 'The same partner key, as a bearer token (MCP clients)' },
      },
      schemas: {
        Ok: { type: 'object', properties: { ok: { type: 'boolean', const: true } } },
        Error: { type: 'object', required: ['error'], properties: { error: { type: 'string', examples: ['invalid', 'unauthorised', 'forbidden', 'not_found', 'rate'] } } },
        Staff: {
          type: 'object',
          description: 'A field or officer account, as listed to an admin. No password hash.',
          properties: {
            id: { type: 'string' }, email: { type: 'string', format: 'email' }, name: { type: 'string' },
            role: { type: 'string', enum: ['field', 'officer'] }, district: { type: ['string', 'null'] },
            disabledAt: { type: ['string', 'null'], format: 'date-time', description: 'Set when switched off' }, createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Role: { type: 'object', properties: { role: { type: 'string', enum: ['farmer', 'field', 'dealer', 'officer', 'admin'] } } },
        Farm: {
          type: 'object',
          description: 'A plot as stored (prisma/schema.prisma, model Farm).',
          properties: {
            id: { type: 'string' }, userId: { type: 'string' }, name: { type: 'string' }, district: { type: 'string', enum: DISTRICTS },
            lat: { type: 'number' }, lng: { type: 'number' }, areaDecimal: { type: 'number' },
            irrigationSource: { type: 'string', enum: ['tubewell', 'canal', 'river', 'rain'] },
            canalContaminated: { type: 'boolean' }, neighbourSameProblem: { type: 'boolean' }, soilPh: { type: ['number', 'null'] },
            boundary: { type: ['array', 'null'], items: { type: 'array', items: { type: 'number' } }, description: 'Drawn corners as [lat, lng] pairs', example: [[23.991, 90.421], [23.992, 90.423], [23.990, 90.424]] },
            pricePerMaund: { type: ['number', 'null'], description: 'BDT, typed by the farmer; only shows money at stake' },
            expectedMaund: { type: ['number', 'null'] }, sprayCostBdt: { type: ['number', 'null'] },
          },
        },
      },
      responses: Object.fromEntries(([
        [400, 'Invalid input', 'invalid'], [401, 'Not signed in, or wrong key', 'unauthorised'], [403, 'Not allowed for this role', 'forbidden'],
        [404, 'Not found, or not yours', 'not_found'], [409, 'Conflict or limit reached', 'limit'], [413, 'Upload too large', 'too_large'],
        [415, 'Not a supported image', 'not_image'], [429, 'Too many requests; try later', 'rate'],
      ] as const).map(([code, description, error]) => [`E${code}`, { description, content: json(ref('Error'), { error }) }])),
    },
  })
}

/** Names each operation (e.g. postApiScansIdVerify) and marks calls that need no sign-in as public. */
function finish(spec: Json): Json {
  for (const [path, item] of Object.entries(spec.paths as Record<string, Record<string, Json>>)) {
    for (const [method, op] of Object.entries(item)) {
      op.operationId ??= method + path.split(/[/{}-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')
      op.security ??= []
    }
  }
  return spec
}
