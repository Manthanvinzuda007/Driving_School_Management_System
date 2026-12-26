# FirstGear Driving School — API Contract

Part 2 (Python FastAPI + PostgreSQL 16+) implements this contract.
In Part 1 (React JS frontend), `VITE_USE_MOCK=true` routes requests from `src/api/` to `src/mocks/`.

## 1. Base & Envelope

- Base path: `/api/v1`
- Vite dev proxy forwards `/api` to `http://127.0.0.1:8000`.
- `VITE_API_BASE_URL=/api/v1`

Success envelope:
```json
{
  "ok": true,
  "data": {}
}
```

Error envelope:
```json
{
  "ok": false,
  "error": {
    "code": "SLOT_TAKEN",
    "message": "This slot was just booked."
  }
}
```

Common error codes:
- `UNAUTHENTICATED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `VALIDATION_ERROR` (422)
- `SLOT_TAKEN` (409)
- `TIMETABLE_CLASH` (409)
- `LATE_CANCEL_CONFIRM` (409)
- `SERVER_ERROR` (500)

## 2. Enums

- **Roles:** `learner | parent | instructor | office | owner`
- **Lesson states:** `booked | done | cancelled | late_cancel | no_show | school_cancelled`
- **Licence stages:** `documents | ll_applied | ll_issued | test_booked | passed | failed | ll_expired`
  - The 5-stop road timeline derives from these stages (`documents`, `ll_issued`, `30-day wait`, `test_booked`, `passed`).
- **Licence radar columns:** `red | amber | green`
- **Lead / enquiry stages:** `new | contacted | trial_booked | trial_done | enrolled | lost`
- **Payment modes:** `cash | card | upi`
- **Invoice states:** `paid | part_paid | not_paid`

## 3. Core Resource Shapes

### lesson
```json
{
  "id": 41,
  "start": "2026-12-28T07:00:00+05:30",
  "stop": "2026-12-28T07:45:00+05:30",
  "state": "booked",
  "is_extra": false,
  "pickup": true,
  "address": "Kothrud, Pune",
  "learner": { "id": 7, "name": "Asha Patil", "mobile": "9000000001" },
  "instructor": { "id": 3, "name": "Meera Joshi" },
  "vehicle": { "id": 7, "code": "Car 7" }
}
```

### slot
```json
{
  "start": "2026-12-28T07:00:00+05:30",
  "stop": "2026-12-28T07:45:00+05:30",
  "instructor_id": 3,
  "vehicle_id": 7,
  "instructor_name": "Meera Joshi",
  "vehicle_code": "Car 7"
}
```

### enrollment
```json
{
  "id": 5,
  "course": "Car Learner",
  "course_id": "car_learner",
  "vehicle_type": "car",
  "total": 20,
  "used": 12,
  "left": 8,
  "signed_at": null
}
```

### progress
```json
{
  "readiness": 62,
  "ready": false,
  "reasons": ["Hill start is 2 of 5", "Reverse parking is 2 of 5"],
  "skills": [
    { "id": 1, "name": "Hill start", "score": 2, "critical": true, "note": "Roll-back on slope." },
    { "id": 2, "name": "Reverse parking", "score": 2, "critical": true, "note": "Needs mirror check." }
  ],
  "notes": [
    {
      "id": 101,
      "lesson_id": 39,
      "date": "2026-12-24T07:45:00+05:30",
      "instructor_name": "Meera Joshi",
      "text": "Good clutch balance on flat roads; practice hill hold and reverse bay."
    }
  ]
}
```

### licence
```json
{
  "case_id": 9,
  "learner_id": 7,
  "learner_name": "Asha Patil",
  "stage": "ll_issued",
  "ll_issue": "2026-12-01",
  "eligible_on": "2026-12-31",
  "ll_expiry": "2027-06-01",
  "test_date": null,
  "radar": "green"
}
```

### invoice
```json
{
  "id": 2,
  "number": "INV/001",
  "learner_id": 7,
  "learner_name": "Asha Patil",
  "date": "2026-12-01",
  "subtotal": 6356,
  "cgst": 572,
  "sgst": 572,
  "amount": 7500,
  "paid": 3750,
  "due": 3750,
  "state": "part_paid"
}
```

## 4. Endpoints

### Auth
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

### Public
- `GET /courses`
- `GET /slots/next`
- `POST /enquiries`
- `POST /contact`

### Leads / Enquiries (Office & Owner)
- `GET /leads`
- `PATCH /leads`
- `POST /leads/{id}/trial`
- `POST /leads/{id}/enroll`

### Learners & Enrollments
- `GET /learners`
- `GET /learners/{id}`
- `POST /learners/{id}/documents`
- `POST /enrollments/{id}/sign`
- `GET /learners/{id}/progress`
- `GET /learners/{id}/licence`
- `GET /learners/{id}/billing`

### Slots, Lessons & Timetable
- `GET /slots`
- `GET /lessons`
- `POST /lessons`
- `POST /lessons/{id}/reschedule`
- `POST /lessons/{id}/cancel`
- `POST /lessons/{id}/complete`
- `GET /timetable`

### Practice Tests
- `GET /tests`
- `POST /tests`
- `POST /tests/{id}/submit`

### Licence Cases
- `PATCH /licence-cases/{id}`
- `GET /licence/radar`

### Fleet, Breakdowns, Rescue, Fines & Payments
- `POST /breakdowns`
- `POST /absences`
- `POST /rescue/preview`
- `POST /rescue/apply`
- `POST /fines`
- `GET /fines/trace`
- `POST /payments`
- `GET /vehicles`
- `GET /vehicles/health`

### Invoices, Analytics & Settings
- `GET /invoices/{id}/pdf`
- `GET /instructors/hours`
- `GET /dashboard`
- `GET /dashboard/export`
- `GET /settings`
- `PATCH /settings`
- `GET|POST|PATCH|DELETE /instructors`
- `GET|POST|PATCH|DELETE /vehicles`
