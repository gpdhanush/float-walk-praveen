import { GoogleBusinessAuthService } from './GoogleBusinessAuthService.js';
import { GoogleBusinessConnectionRepository } from '../../infrastructure/db/repositories/GoogleBusinessConnectionRepository.js';
import { TestimonialRepository } from '../../infrastructure/db/repositories/TestimonialRepository.js';
export interface GoogleReview {
    reviewId?: string;
    reviewer?: {
        displayName?: string;
    };
    starRating?: 'STAR_RATING_UNSPECIFIED' | 'ONE' | 'TWO' | 'THREE' | 'FOUR' | 'FIVE';
    comment?: string;
    createTime?: string;
}
export declare class GoogleReviewSyncService {
    private readonly auth;
    private readonly connections;
    private readonly testimonials;
    constructor(auth: GoogleBusinessAuthService, connections: GoogleBusinessConnectionRepository, testimonials: TestimonialRepository);
    fetchReviews(): Promise<GoogleReview[]>;
    sync(): Promise<{
        total_fetched: number;
        created: number;
        updated: number;
        skipped: number;
        failed: number;
    }>;
}
//# sourceMappingURL=GoogleReviewSyncService.d.ts.map