# 16. Customer Care: the human handover

**Client request (December 2026):** when Bella can't help, or a customer asks for a person, the request goes to the support team with the customer's details and the conversation so far. The team works it in the dashboard (Pending → Being handled → Resolved), replies by email, and escalates what they can't resolve to management. Nobody watches the chat live.

- Customer support address: **support@belioras.com**
- Management, for escalations only: **info@belioras.com**

## What the website does already

- **Chat (Bella):** a "Speak to our Customer Care team" button, and the chat footer link, open a short form: name, email, optional order number, message. Sending it posts the request with the conversation so far.
- **Contact page:** unchanged form; it posts to the existing `POST storefront/contact`.
- **Dashboard → Customer Care** (`/dashboard/support`, permission key `support`):
  - tabs Pending / Being handled / Resolved / Escalated, with counts
  - search by name, email or order number
  - a request view showing:
    - the details, with a link to the order when `orderId` is set
    - the message
    - the Bella conversation
    - replies and notes
  - actions: Take this request, Reply by email, Add a note, Mark resolved / Reopen, Escalate to management
  - a sidebar badge counting Pending requests, checked every minute
- **Until these endpoints exist:**
  - The chat form falls back to `POST storefront/contact`, with the order number and conversation written into the message.
  - The dashboard lists `GET admin/contact/messages` read-only, with "Reply by email" opening the staff member's own email app.
  - Nothing a customer sends is lost in between.

Frontend code: `src/services/support/supportApi.js`, `src/components/layout/chat/HandoverForm.jsx`, `src/AdminDashboard/pages/23.support/`.

## Endpoints needed

All under `/api/v1`. Response bodies in the usual `{ data }` envelope.

### `POST storefront/support/requests` (public, rate-limited)

```js
{
  name: string,            // up to 80
  email: string,           // up to 160, valid email
  orderNumber?: string,    // up to 40
  message: string,         // up to 2000
  transcript: [{ role: "customer" | "assistant", name: string, text: string }], // up to 20 lines, 1000 chars each
  page?: string,           // the page they were on, up to 200
  source: "bella" | "contact",
}
```

1. Store it with `status: "pending"`, `createdAt`, empty `replies` and `notes`, `assignee: null`. If `orderNumber` matches an order, set `orderId`.
2. Email **support@belioras.com**:
   - subject "New customer request: {name}"
   - the message, details and conversation
   - a link to `https://belioras.com/dashboard/support?request={id}`
   - reply-to set to the customer
3. Email the customer an acknowledgement from support@belioras.com: "Thank you, {name}. Our Customer Care team has your request and will reply within one working day."
4. Return the stored request (201).

The existing **`POST storefront/contact`** should create a request too, with `source: "contact"`, `subject` kept, and the same emails. The contact page then flows into the same inbox.

### Staff endpoints (permission `support`; view to read, edit to write)

| Method | Path | Body | Does |
|---|---|---|---|
| GET | `admin/support/requests` | (optional `?status=&q=`) | All requests, newest first. List items may omit `transcript`, `replies` and `notes`. |
| GET | `admin/support/requests/:id` | | One request in full. |
| PATCH | `admin/support/requests/:id` | `{ status?, assigneeId? }` | `status` is one of `pending`, `handling`, `resolved`, `escalated`. "Take this request" sends `{ status: "handling", assigneeId }`. |
| POST | `admin/support/requests/:id/replies` | `{ body }` | Emails the customer from support@belioras.com (reply-to support@), quoting their request. Stores `{ id, body, author: { id, name }, createdAt }` in `replies`. Sets status to `handling` if it was `pending`. |
| POST | `admin/support/requests/:id/notes` | `{ body }` | Internal note, never emailed. Stored in `notes` the same way. |
| POST | `admin/support/requests/:id/escalate` | `{ note }` | Emails **info@belioras.com** the whole request (details, message, conversation, replies, notes) plus the note. Stores the note in `notes` with `escalation: true`. Sets status `escalated`. |

The request object the dashboard reads:

```js
{
  id, source, status, name, email, orderNumber, orderId, message, page, createdAt,
  transcript: [{ role, name, text }],
  replies: [{ id, body, author: { id, name }, createdAt }],
  notes: [{ id, body, author: { id, name }, createdAt, escalation?: true }],
  assignee: { id, name } | null,
}
```

Record every staff write in the audit log, which the Activity page shows. The dashboard labels them "Took a customer request", "Replied to a customer request", "Resolved a customer request" and "Escalated a customer request to management".

### Reminder

A scheduled job emails support@belioras.com once a day listing requests still `pending` after 24 hours, each with its dashboard link.

### Permission

Add the section key **`support`** to roles:
- The Administrator role has it as always.
- The "Customer support" role should default to `support: "edit"`. The bundled seed (`src/data/rolesSeed.js`) already does.
- The role editor will send `permissions.support`, so the server must accept that key.

## Email

All of this depends on the server sending email (ZeptoMail is wired; it needs its token and SPF/DKIM DNS records for belioras.com). The same setup makes order and contact emails send.

## Later

When a customer answers a reply email, the answer lands in the support@belioras.com mailbox, not the dashboard thread. Bringing replies into the thread needs inbound email (a ZeptoMail/Mailgun inbound route posting to the API), which is a later step.

## Done when

1. In the chat, ask for a person and send the form. support@belioras.com receives the email, the customer gets the acknowledgement, and the request is under Pending in Dashboard → Customer Care with the conversation.
2. Take it, reply, and the customer receives the reply. Mark it resolved and it moves to Resolved.
3. Escalate another request: info@belioras.com receives the full request, and it shows under Escalated.
4. A message from the contact page appears in the same inbox.
