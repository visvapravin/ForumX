# 05 — Complete REST API Reference Table

| Method | Path | Scope | Required Role | X-Tenant | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/platform/auth/login` | PLATFORM | Public | No | Login for PLATFORM_ADMIN credentials |
| `POST` | `/api/v1/platform/tenants` | PLATFORM | PLATFORM_ADMIN | No | Create new tenant |
| `GET` | `/api/v1/platform/tenants` | PLATFORM | PLATFORM_ADMIN | No | List all tenants (paginated) |
| `GET` | `/api/v1/platform/tenants/{id}` | PLATFORM | PLATFORM_ADMIN | No | Get tenant details by ID |
| `POST` | `/api/v1/platform/tenants/{id}/admin-invitations` | PLATFORM | PLATFORM_ADMIN | No | Invite Tenant Admin |
| `POST` | `/api/v1/auth/tenant-admin-invitations/accept` | TENANT | Public | Token | Accept Tenant Admin invitation |
| `POST` | `/api/v1/auth/login` | TENANT | Public | Yes | Tenant user/staff/admin login |
| `POST` | `/api/v1/auth/register` | TENANT | Public | Yes | Public user registration |
| `POST` | `/api/v1/auth/staff/invitations` | TENANT | TENANT_ADMIN | Yes | Invite staff (MODERATOR) |
| `POST` | `/api/v1/auth/staff/invitations/accept` | TENANT | Public | Token | Accept staff invitation |
| `GET` | `/api/v1/auth/staff` | TENANT | TENANT_ADMIN | Yes | List tenant staff members |
| `GET` | `/api/v1/questions` | TENANT | USER+ | Yes | List questions (paginated) |
| `POST` | `/api/v1/questions` | TENANT | USER+ | Yes | Create question |
| `GET` | `/api/v1/questions/{id}` | TENANT | USER+ | Yes | Get question detail (records unique view) |
| `PUT` | `/api/v1/questions/{id}` | TENANT | USER / MOD | Yes | Update question content |
| `DELETE`| `/api/v1/questions/{id}` | TENANT | USER / MOD | Yes | Soft-delete question |
| `GET` | `/api/v1/questions/search` | TENANT | USER+ | Yes | Keyword search over questions |
| `POST` | `/api/v1/questions/{id}/answers` | TENANT | USER+ | Yes | Post answer to question |
| `GET` | `/api/v1/questions/{id}/answers` | TENANT | USER+ | Yes | List answers for question |
| `POST` | `/api/v1/comments` | TENANT | USER+ | Yes | Add comment to question or answer |
| `GET` | `/api/v1/comments` | TENANT | USER+ | Yes | List comments by question or answer ID |
| `POST` | `/api/v1/votes` | TENANT | USER+ | Yes | Cast or toggle vote (UPVOTE / DOWNVOTE) |
| `GET` | `/api/v1/votes/questions/{id}/score` | TENANT | USER+ | Yes | Get score & userVote for question |
| `GET` | `/api/v1/votes/answers/{id}/score` | TENANT | USER+ | Yes | Get score & userVote for answer |
| `GET` | `/api/v1/votes/comments/{id}/score` | TENANT | USER+ | Yes | Get score & userVote for comment |
| `POST` | `/api/v1/moderation/reports` | TENANT | USER+ | Yes | Report question/answer/comment |
| `GET` | `/api/v1/moderation/queue` | TENANT | MOD / ADMIN | Yes | List moderation reports |
| `POST` | `/api/v1/moderation/reports/{id}/claim` | TENANT | MOD / ADMIN | Yes | Claim report for review |
| `POST` | `/api/v1/moderation/reports/{id}/decision` | TENANT | MOD / ADMIN | Yes | Execute moderation decision |
| `POST` | `/api/v1/support/tickets` | TENANT | USER+ | Yes | Open private support ticket |
| `GET` | `/api/v1/support/tickets` | TENANT | USER+ | Yes | List support tickets |
| `GET` | `/api/v1/support/tickets/summary` | TENANT | MOD / ADMIN | Yes | Get dashboard summary metrics |
| `POST` | `/api/v1/support/tickets/{id}/assign` | TENANT | MOD / ADMIN | Yes | Claim/assign ticket to moderator |
| `PUT` | `/api/v1/support/tickets/{id}/status` | TENANT | MOD / ADMIN | Yes | Update ticket status |
| `POST` | `/api/v1/chat/{ticketId}/messages` | TENANT | USER / MOD | Yes | Send chat message |
| `GET` | `/api/v1/chat/{ticketId}/messages` | TENANT | USER / MOD | Yes | Get chat history (cursor paginated) |
| `POST` | `/api/v1/chat/{ticketId}/join` | TENANT | MODERATOR | Yes | Join live support room |
| `POST` | `/api/v1/chat/{ticketId}/leave` | TENANT | MODERATOR | Yes | Leave live support room |
| `GET` | `/api/v1/chat/{ticketId}/participants` | TENANT | USER / MOD | Yes | Get active room participants |
| `GET` | `/api/v1/notifications` | TENANT | USER+ | Yes | List notifications (paginated) |
| `PUT` | `/api/v1/notifications/{id}/read` | TENANT | USER+ | Yes | Mark single notification as read |
| `PUT` | `/api/v1/notifications/read-all` | TENANT | USER+ | Yes | Mark all notifications as read |
| `GET` | `/api/v1/presence/online` | TENANT | MOD / ADMIN | Yes | List online users in tenant |
