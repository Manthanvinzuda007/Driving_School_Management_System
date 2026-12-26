# FirstGear Driving School — REST API Reference

Base prefix: `/api/v1`  
Interactive schema & OpenAPI explorer: `GET /docs` (Swagger UI) and `GET /openapi.json`.

For canonical entity shapes and status enums, see [API_CONTRACT.md](API_CONTRACT.md).

---

## 1. Envelopes, Timezone & Error Format

All JSON endpoints return one of two envelopes:

```json
{"ok": true, "data": {}}
```

```json
{"ok": false, "error": {"code": "SLOT_TAKEN", "message": "This slot was just booked."}}
```

- **Timestamps & business rules:** Stored in UTC (`timestamptz`), evaluated in `Asia/Kolkata`.
- **Money:** Returned as INR decimals/numbers matching `NUMERIC(10,2)`.
- **Standard & domain error codes:**
  - `AUTH_REQUIRED` (`401`): Missing or invalid access/refresh session
  - `FORBIDDEN` (`403`): Missing/invalid `X-CSRF-Token`, insufficient role, or cross-user access
  - `NOT_FOUND` (`404`): Resource does not exist
  - `SLOT_TAKEN` / `OUTSIDE_HOURS` / `LL_REQUIRED` / `LL_EXPIRED` / `TEST_WINDOW` / `LATE_CANCEL_CONFIRM` / `EXTRA_CONFIRM` / `OVERPAYMENT` / `CONFLICT` (`409` / `400`): Domain rule conflict
  - `VALIDATION` (`422`): Pydantic request/query validation failure
  - `RATE_LIMITED` (`429`): Public/login rate limit exceeded
  - `SERVER_ERROR` (`500`): Unexpected internal error

---

## 2. Authentication & CSRF

- `POST /api/v1/auth/login` sets three cookies:
  - `fg_access_token` (`HttpOnly`, `SameSite=Lax`)
  - `fg_refresh_token` (`HttpOnly`, `SameSite=Lax`)
  - `fg_csrf_token` (readable by JS when needed) and also returns `csrf_token` in the JSON `data` payload
- Every authenticated mutating request (`POST`, `PATCH`, `PUT`, `DELETE`) requires `X-CSRF-Token` matching `fg_csrf_token`.
- Browser clients send cookies (`credentials: 'include'`). On `401 AUTH_REQUIRED`, the frontend calls `POST /api/v1/auth/refresh` once (rotating the refresh token) and retries the request.

---

## 3. Endpoints by Module

### Health
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Liveness check (`{"status": "ok"}`) |

### Auth
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Public (rate-limited) | Sign in with mobile/email + password; sets auth + CSRF cookies |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie | Rotate refresh token and issue fresh access + CSRF tokens |
| `POST` | `/api/v1/auth/logout` | Any | Revoke refresh token and clear cookies |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current authenticated user (`user` + `csrf_token`) |

### Courses & Public Slots
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/courses` | Public | Active driving courses, pricing, inclusions |
| `GET` | `/api/v1/slots/next` | Public | Earliest upcoming free slot preview (`vehicle_type` optional) |

### Leads & Enquiries
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/enquiries` | Public (rate-limited) | Multi-step enquiry intake; returns lead with reference number |
| `POST` | `/api/v1/contact` | Public (rate-limited) | Contact page message intake |
| `GET` | `/api/v1/leads` | `office`, `owner` | Paginated leads for Kanban & follow-ups |
| `POST` | `/api/v1/leads` | `office`, `owner` | Quick-add lead from office Kanban |
| `PATCH` | `/api/v1/leads` | `office`, `owner` | Update lead stage/details with `id` in body |
| `PATCH` | `/api/v1/leads/{lead_id}` | `office`, `owner` | Update lead stage, follow-up date, notes |
| `POST` | `/api/v1/leads/{lead_id}/trial` | `office`, `owner` | Book a 30-min trial lesson directly from lead |
| `POST` | `/api/v1/leads/{lead_id}/enroll` | `office`, `owner` | Convert lead to learner, enrollment, invoice, and licence case without duplicate learner |

### Learners, Documents & Enrollment Signing
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/learners` | Authenticated (scoped) | List learners (parent sees own children; instructor sees assigned learners; staff sees all, searchable/paginated) |
| `GET` | `/api/v1/learners/{learner_id}` | Authenticated (scoped) | Learner profile, active enrollment, licence summary, recent lessons |
| `PATCH` | `/api/v1/learners/{learner_id}` | Learner self / `office`, `owner` | Update learner profile & address details |
| `POST` | `/api/v1/learners/{learner_id}/documents` | Learner self / `office`, `owner` | Upload JPG/PNG/PDF document (max 5 MB, content-validated, saved outside static paths) |
| `GET` | `/api/v1/learners/{learner_id}/documents/{doc_id}` | Authenticated (scoped) | Stream uploaded learner document |
| `POST` | `/api/v1/enrollments/{enrollment_id}/sign` | Learner self / `office`, `owner` | Save enrollment signature PNG data URL and timestamp |

### Booking & Timetable
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/slots` | Authenticated | 14-day available slots (06:00–20:00 IST, respecting instructor shifts, woman preference, pick-up buffer, absences, and PostgreSQL exclusions) |
| `GET` | `/api/v1/lessons` | Authenticated (scoped) | Paginated/filtered lessons for learner, parent, instructor, or office |
| `GET` | `/api/v1/lessons/{lesson_id}` | Authenticated (scoped) | Single lesson details |
| `POST` | `/api/v1/lessons` | `learner`, `office`, `owner` | Book a lesson (`ACCEPT_EXTRA` required beyond course count; enforces PostgreSQL `btree_gist` exclusion -> `409 SLOT_TAKEN`) |
| `POST` | `/api/v1/lessons/{lesson_id}/reschedule` | `learner`, `office`, `owner` | Atomically cancel old lesson and create moved lesson in one transaction |
| `POST` | `/api/v1/lessons/{lesson_id}/cancel` | `learner`, `office`, `owner` | Cancel lesson (`confirm_late=true` required < 3 hours before start; `late_cancel` counts toward balance, `school_cancelled` does not) |
| `POST` | `/api/v1/lessons/{lesson_id}/complete` | `instructor`, `office`, `owner` | Mark lesson `done` (with per-skill 1–5 ratings and note) or `no_show` |
| `GET` | `/api/v1/timetable` | `office`, `owner` | Day/date timetable grouped for instructor or vehicle drag-and-drop |

### Progress & Practice Tests
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/learners/{learner_id}/progress` | Authenticated (scoped) | Readiness (60% skills + 25% completion + 15% last 3 mocks), critical skill check, reasons, weak skills, lesson notes |
| `GET` | `/api/v1/tests` | Authenticated (scoped) | List practice test attempt history |
| `POST` | `/api/v1/tests` | `learner`, `office`, `owner` | Start a 10-question practice test (answers hidden before submit) |
| `POST` | `/api/v1/tests/{attempt_id}/submit` | `learner`, `office`, `owner` | Score attempt and return wrong-answer review |

### Licence Cases & Radar
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/learners/{learner_id}/licence` | Authenticated (scoped) | Licence case, stage, eligible date (`+30d`), expiry (`+6m`), radar status |
| `GET` | `/api/v1/licence/radar` | `office`, `owner` | Cases grouped into Red (`<=15d`), Amber (`16–45d`), Green (`>45d`) columns |
| `PATCH` | `/api/v1/licence-cases/{case_id}` | `learner`, `office`, `owner` | Update LL issue/number, test date (validated inside 30d..6m window, reserves most-used car), pass/fail outcome |

### Fleet, Breakdowns, Rescue & Fines
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/vehicles` | `instructor`, `office`, `owner` | List school cars & scooters |
| `POST` | `/api/v1/vehicles` | `owner` | Add a vehicle |
| `PATCH` | `/api/v1/vehicles/{vehicle_id}` | `office`, `owner` | Update vehicle status/details |
| `DELETE` | `/api/v1/vehicles/{vehicle_id}` | `owner` | Deactivate vehicle |
| `GET` | `/api/v1/vehicles/health` | `office`, `owner` | Vehicle status, papers with due dates, breakdown counts, total cost |
| `POST` | `/api/v1/vehicles/logs` | `office`, `owner` | Record service or fuel log entry |
| `POST` | `/api/v1/breakdowns` | `instructor`, `office`, `owner` | Report vehicle breakdown (marks vehicle broken) |
| `POST` | `/api/v1/absences` | `instructor`, `office`, `owner` | Report instructor sickness/absence window |
| `POST` | `/api/v1/rescue/preview` | `office`, `owner` | Non-mutating reassignment preview (same slot first, then 3 nearest slots) |
| `POST` | `/api/v1/rescue/apply` | `office`, `owner` | Move affected lessons atomically without deducting extra learner balance |
| `GET` | `/api/v1/fines` | `office`, `owner` | List traffic fines with matched/unmatched status |
| `GET` | `/api/v1/fines/trace` | `office`, `owner` | Look up driver (`done` lesson matching `block_start <= offence_at <= stop_at`) |
| `POST` | `/api/v1/fines` | `office`, `owner` | Record fine and link matching lesson/instructor when found |

### Billing, Payments & Instructor Hours
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/learners/{learner_id}/billing` | Authenticated (scoped; `instructor` forbidden) | Totals (`total`, `paid`, `due`), GST breakup, invoice list |
| `GET` | `/api/v1/invoices/{invoice_id}/pdf` | Authenticated (scoped; `instructor` forbidden) | Stream ReportLab-generated GST invoice PDF (`application/pdf`) |
| `GET` | `/api/v1/payments` | `office`, `owner` | List invoices and recent payment records |
| `POST` | `/api/v1/payments` | `office`, `owner` | Record `cash`, `card`, or `upi` payment (blocks `OVERPAYMENT`) |
| `POST` | `/api/v1/payments/webhook` | HMAC signed | Idempotent gateway webhook verified with `WEBHOOK_SECRET` & `gateway_event_id` |
| `GET` | `/api/v1/instructors/hours` | `office`, `owner` | Done lesson count, teaching hours, hourly rate & payable summary |

### Owner Analytics, Settings & Notifications
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/dashboard` | `owner` | KPIs, income by course, cost & breakdowns per car, pass rate, enquiry funnel, busy-hours heatmap (`period=today|week|month`) |
| `GET` | `/api/v1/dashboard/export` | `owner` | Download dashboard report (`format=xlsx`, `pdf`, or `csv`) |
| `GET` | `/api/v1/settings` | `office`, `owner` | School settings + instructor list |
| `PATCH` | `/api/v1/settings` | `owner` | Update hours, cancel window, course prices, GST rate, extra lesson fee |
| `GET` | `/api/v1/instructors` | `office`, `owner` | List instructors |
| `POST` | `/api/v1/instructors` | `owner` | Add instructor + user login |
| `PATCH` | `/api/v1/instructors/{instructor_id}` | `owner` | Update instructor shift/rate/active flag |
| `DELETE` | `/api/v1/instructors/{instructor_id}` | `owner` | Deactivate instructor |
| `GET` | `/api/v1/notifications` | `office`, `owner` | Recent outbound reminder log entries |
| `POST` | `/api/v1/notifications/run` | `office`, `owner` | Trigger deduplicated reminder job pass (`lesson_reminder`, `ll_expiry`, `vehicle_paper`, `payment_due`) |
