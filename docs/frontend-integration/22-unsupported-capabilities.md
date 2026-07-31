# 22 — Unsupported Capabilities Register (DO NOT BUILD)

> [!WARNING]
> **CRITICAL FOR FRONTEND DEVELOPERS**:
> The following list contains features commonly expected in social/discussion software that are **NOT SUPPORTED** by the ForumX backend v1.0. The frontend **MUST NOT** build mock UIs, localStorage fallbacks, or client-side fake states for these features.

| Feature | Backend Status | Guidance for Frontend Developers |
| :--- | :--- | :--- |
| **Nested/Threaded Comments** | **NOT SUPPORTED** | All comments on questions and answers are flat lists. Do NOT build multi-level nested comment UI. |
| **Accepted/Marked Solutions** | **NOT SUPPORTED** | Answer entities do not possess an `isAccepted` field or acceptance endpoint. |
| **Categories & Tags** | **NOT SUPPORTED** | Question entities do not support categories, tags, or taxonomy filters. |
| **User Reputation / Badges** | **NOT SUPPORTED** | No reputation engine or badge tracking API exists. |
| **Bookmarks / Saved Items** | **NOT SUPPORTED** | No bookmark API endpoint is active in the production backend. |
| **Public Chat Rooms** | **NOT SUPPORTED** | Chat engine is restricted exclusively to private support ticket sessions. |
| **Rich Media File Uploads** | **NOT SUPPORTED** | Attachments/S3 uploads are not implemented in REST contracts. |
| **Tenant Billing & Subscriptions**| **NOT SUPPORTED** | Subscriptions and payment gateways do not exist in backend APIs. |
| **Custom Domains** | **NOT SUPPORTED** | Multitenancy operates strictly via the `X-Tenant` header / tenant slug. |
