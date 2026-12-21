# 15 — Bella, the shopping assistant: server changes

The chat assistant in the bottom-right corner of the shop is now **Bella**. She is modelled on the QVFits assistant (Vee). The frontend is done. This page lists what the **server** needs to store so the dashboard can edit her and see what shoppers ask.

Until the server has these, Bella still works with built-in defaults. The dashboard shows "Waiting on a server update" and doesn't save.

| # | Item | Server work | Priority |
|---|---|---|---|
| 1 | Bella's settings | Store and return `settings.assistant` | **Required** to edit her in the dashboard |
| 2 | Questions shoppers asked | New `assistant/questions` resource | **Required** for Dashboard › Bella › Questions |
| 3 | Permission for the Bella page | Accept `assistant` as a role permission key | **Required** if role permissions are validated |
| 4 | Catalogue for the AI | None; keep the public routes below stable | Note |

---

## 1. Settings: `settings.assistant`

**Frontend (done):** Dashboard › Bella › Settings saves this section through the existing `PATCH /api/v1/admin/settings`. The chat reads it from `GET /api/v1/storefront/settings`, and the Netlify Function reads it too (name and tone).

```js
assistant: z.object({
  enabled:  z.boolean().default(true),
  name:     z.string().trim().min(1).max(24).default("Bella"),
  greeting: z.string().trim().max(240).default("Hello, I'm Bella. Ask me about shipping, returns or sizing, or tell me what you're looking for."),
  tone:     z.enum(["playful", "balanced", "straight"]).default("balanced"),
  chips:    z.array(z.string().trim().min(1).max(40)).max(6).default([]),
}).optional()
```

- Return it on **both** the admin and the storefront settings routes. Nothing in it is private.
- The frontend sends it only once a settings response contains the `assistant` key (see `PENDING_SETTINGS` in [settingsApi.js](../src/services/content/settingsApi.js)). Seeding the default above is the simplest way to switch it on.

**Done when:** you change the greeting in Dashboard › Bella, save, reload the shop, and the chat opens with the new greeting.

## 2. Questions: `assistant/questions`

**Frontend (done):** every question a shopper sends Bella is posted once, fire-and-forget, with whether she could answer it. The dashboard lists them with the unanswered ones first, and staff can delete them.

| Endpoint | Auth | Body / response |
|---|---|---|
| `POST /api/v1/storefront/assistant/questions` | None (public) | `{ text: string ≤ 200, answered: boolean }` → `201` |
| `GET /api/v1/admin/assistant/questions` | Staff, section `assistant` (view) | `{ data: [{ id, text, answered, createdAt }] }`, newest first |
| `DELETE /api/v1/admin/assistant/questions/:id` | Staff, section `assistant` (edit) | `204` |

- **Store only `text`, `answered` and `createdAt`.** No IP address, user id, name or contact: the shop tells shoppers only the words are kept.
- Keep the **newest 200**, dropping older ones on insert.
- The POST is public, so **rate-limit it per IP** (for example 30 a minute) and trim `text` to 200 characters. The frontend ignores any error.
- Until `GET` exists, a `404` there makes the dashboard show "Waiting on a server update".

**Done when:** you ask Bella something in the shop and it appears in Dashboard › Bella › Questions.

## 3. Role permission `assistant`

The dashboard has a new section, **Bella**, with permission key `assistant` (none / view / edit), set in Team & roles. The locked Administrator role always has it. If the server validates the keys in `role.permissions`, add `assistant`. Otherwise saving a role that grants it will fail.

## 3a. Handing over to a person

When Bella can't help, the chat now hands the customer to Customer Care with the conversation so far. The endpoints, emails and dashboard for that are in [16 — Customer Care: the human handover](16-customer-care-handover.md).

## 4. The AI half: no server work

Bella's AI replies come from the Netlify Function `netlify/functions/chat.mjs` (Google Gemini). The key is `GEMINI_API_KEY` in Netlify's environment, never on the API server. Every five minutes, per function instance, the function reads these public routes:

```
GET {API_ORIGIN}/api/v1/storefront/products
GET {API_ORIGIN}/api/v1/storefront/taxonomy/colors
GET {API_ORIGIN}/api/v1/storefront/taxonomy/sizes
GET {API_ORIGIN}/api/v1/storefront/settings
```

Please keep them public and their fields stable. Without the key, or if Gemini fails, Bella answers in the browser from her own rules: the FAQ, payment and contact facts, and product search.
