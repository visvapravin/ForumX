# 06 — TypeScript DTO Catalog

```typescript
// Authentication & Scope DTOs
export interface LoginRequest {
    username: string;
    password: string;
}

export interface LoginResponse {
    token: string;
    userId: number;
    username: string;
    email: string;
    tenantId: number | null;
    roles: string[];
    scope: 'PLATFORM' | 'TENANT';
}

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
}

// Question Domain DTOs
export interface QuestionResponse {
    id: number;
    title: string;
    content: string;
    status: 'OPEN' | 'SOLVED' | 'CLOSED';
    viewCount: number;
    answerCount: number;
    voteScore: number;
    pinned: boolean;
    locked: boolean;
    authorId: number;
    authorUsername: string;
    tenantId: number;
    createdAt: string;
    updatedAt: string;
}

export interface CreateQuestionRequest {
    title: string;
    content: string;
}

// Vote DTOs
export type VoteType = 'UPVOTE' | 'DOWNVOTE';

export interface ScoreResponse {
    targetId: number;
    targetType: 'QUESTION' | 'ANSWER' | 'COMMENT';
    score: number;
    userVote: VoteType | null;
}

export interface VoteRequest {
    targetId: number;
    targetType: 'QUESTION' | 'ANSWER' | 'COMMENT';
    voteType: VoteType;
}

// Support Chat DTOs
export interface ChatMessageResponse {
    id: number;
    sessionId: number;
    ticketId: number;
    senderId: number;
    senderUsername: string;
    content: string;
    createdAt: string;
}

export interface ChatMessageHistoryResponse {
    items: ChatMessageResponse[];
    hasMore: boolean;
    nextBeforeMessageId: number | null;
}

// Moderation DTOs
export type ReportReason = 'SPAM' | 'HARASSMENT' | 'HATE_SPEECH' | 'MISINFORMATION' | 'ABUSE' | 'COPYRIGHT' | 'DUPLICATE' | 'OTHER';
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
export type ModerationAction = 'DISMISS' | 'HIDE_CONTENT' | 'DELETE_CONTENT' | 'WARN_USER' | 'SUSPEND_USER' | 'BAN_USER';

export interface ModerationReportResponse {
    id: number;
    targetType: 'QUESTION' | 'ANSWER' | 'COMMENT';
    targetId: number;
    reporterId: number;
    reporterUsername: string;
    assignedToId: number | null;
    assignedToUsername: string | null;
    reason: ReportReason;
    details: string;
    status: ReportStatus;
    actionTaken: ModerationAction | null;
    createdAt: string;
}
```
