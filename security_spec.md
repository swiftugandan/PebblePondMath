# PebblePond Maths — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Family Isolation (Master Gate)**: A family document `/families/{uid}` and every subcollection document (`children`, `progress`, `fixits`, `sessions`) are strictly owned by `uid == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Parent Existence Invariant**: No `ChildProfile`, `PuzzleProgress`, `FixItItem`, or `ActivitySession` may be created unless `/families/{uid}` exists and belongs to `request.auth.uid`.
3. **Child Reference Integrity**: No `PuzzleProgress`, `FixItItem`, or `ActivitySession` may be created unless `/families/{uid}/children/{childId}` exists.
4. **Immutability & Temporal Integrity**: `ownerId`, `childId`, `puzzleId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once a `FixItItem` reaches `resolved == true`, it cannot be mutated again. `ActivitySession` documents are strictly append-only (updates forbidden).
6. **Strict Schema & Bounds**: Every string enforces `.size()` bounds; `solvedWays` enforces list size `<= 20` and element type checks; document IDs match `^[a-zA-Z0-9_\-]+$`; `hasOnly` blocks shadow/ghost fields.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get` on `/families/userA/children/child1`.
2. **Identity Spoofing**: User A creates `/families/userA/children/c1` with `ownerId: "userB"`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/families/userA`.
4. **Shadow Ghost Field**: User A updates `/families/userA` adding `{ isAdmin: true }`.
5. **ID Poisoning**: User A writes `/families/userA/children/<200-char-id-with-slashes>`.
6. **Orphaned Progress**: User A creates `/families/userA/progress/p1` referencing nonexistent `childId: "ghost"`.
7. **Timestamp Spoofing**: User A creates `/families/userA/sessions/s1` with backdated client `createdAt`.
8. **Immutable Field Mutation**: User A updates `ownerId` or `createdAt` on an existing child profile.
9. **Value Poisoning**: User A sets `yearLevel: 99` or `parentPin: "abcd"` or `name: "<200-char-string>"`.
10. **Array Flood**: User A sets `solvedWays` with 50 items or non-string first element `[123]`.
11. **Terminal State Bypass**: User A updates an already `resolved: true` Fix-It item back to `resolved: false`.
12. **Session Tampering**: User A attempts `update` on an append-only `ActivitySession` document.
