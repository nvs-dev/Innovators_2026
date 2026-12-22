# Security Specification — ShellMate

## 1. Data Invariants
- A student profile (`/students/{uid}`) contains PII (`email`, `contact1Phone`, `contact2Phone`, `rollNumber`) and is strictly readable and writable only when `request.auth.uid == uid` and `request.auth.token.email_verified == true`.
- An assessment result (`/assessments/{assessmentId}`), check-in (`/checkins/{checkinId}`), wearable reading (`/wearable_readings/{readingId}`), meetup (`/meetups/{meetupId}`), or risk alert (`/risk_alerts/{alertId}`) cannot be created unless the parent `/students/{uid}` document exists and `incoming().uid == request.auth.uid`.
- Every timestamp field (`createdAt`, `updatedAt`) must equal `request.time`.
- `createdAt` and `uid` are immutable on all updates.
- Clinical assessments, check-ins, wearable readings, and risk alert logs are immutable after creation (no client-side edits or deletions).
- Meetup documents lock permanently once `status` reaches terminal state (`completed` or `cancelled`).
- All `allow list` queries strictly evaluate `resource.data.uid == request.auth.uid`, except `/counsellor_notifications` which also permits verified counsellors.
- `/counsellor_notifications` can only be created for `moderate`, `elevated`, or `high` severity with initial status `new` and empty `counsellorNote`.
- Only verified counsellors (bootstrapped email or `/counsellors/{uid}` record) can acknowledge or mark notifications as `followed_up`, and `followed_up` is terminal.
- `/counsellors/{uid}` is read-only from clients so no user can self-assign a counsellor role.

## 2. Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user profile read**: Authenticated User B calls `get('/students/userA')`.
2. **Identity spoofing on assessment**: Authenticated User A creates `/assessments/a1` with `{ uid: 'userB', ... }`.
3. **Shadow field injection on profile**: Authenticated User A creates `/students/userA` with extra field `isAdmin: true`.
4. **Unverified email write**: Token with `email_verified: false` attempts to write `/students/userA`.
5. **Poisoned ID string**: Create `/assessments/${'x'.repeat(200)}` (exceeds 128 chars or invalid chars).
6. **Client-forged timestamp**: Create `/checkins/c1` with `createdAt: Timestamp.fromDate(new Date('2020-01-01'))`.
7. **Orphan record**: User without `/students/{uid}` attempts to create `/assessments/a1`.
8. **Blanket list scraping**: User A queries `collection('assessments')` without `where('uid', '==', userA)`.
9. **Value poisoning on update**: User A updates `/students/userA` setting `pearls: 99999999` or `fullName: 12345`.
10. **Immutable field tampering**: User A updates `/students/userA` changing `createdAt` or `uid`.
11. **Terminal state bypass**: User A updates `/meetups/m1` from `status: 'cancelled'` back to `status: 'requested'`.
12. **Array flooding**: User A updates `/students/userA` with `primaryStressors` array containing 25 items (limit is 6).
13. **Self-assigned counsellor privilege**: User A writes `/counsellors/userA`.
14. **Student updates counsellor alert status**: Student attempts to update `/counsellor_notifications/cn1` to `status: 'followed_up'`.
15. **Unverified counsellor email spoof**: Token with `email: 'nvssharmila2907@gmail.com'` and `email_verified: false` lists `/counsellor_notifications`.
