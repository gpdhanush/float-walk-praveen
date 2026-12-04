export type TestimonialSource = 'manual' | 'google';
export interface TestimonialRecord {
    id: number;
    source: TestimonialSource;
    google_review_id: string | null;
    google_location_id: string | null;
    google_reviewer_name: string | null;
    customer_name: string;
    rating: number;
    testimonial: string;
    service: string | null;
    review_date: string | null;
    is_published: number;
    created_at: string;
    updated_at: string;
}
export interface PublicTestimonial {
    id: number;
    customer_name: string;
    rating: number;
    testimonial: string;
    service: string | null;
    review_date: string | null;
    source: TestimonialSource;
}
export interface AdminTestimonialFilters {
    page: number;
    limit: number;
    search?: string;
    source?: TestimonialSource;
    rating?: number;
    is_published?: boolean;
}
export interface GoogleTestimonialInput {
    google_review_id: string;
    google_location_id: string;
    google_reviewer_name: string;
    customer_name: string;
    rating: number;
    testimonial: string;
    review_date: string | null;
}
export declare class TestimonialRepository {
    listAdmin(filters: AdminTestimonialFilters): Promise<{
        rows: TestimonialRecord[];
        total: number;
    }>;
    getById(id: number): Promise<TestimonialRecord | null>;
    create(data: {
        customer_name: string;
        rating: number;
        testimonial: string;
        service?: string | null;
        review_date?: string | null;
        is_published?: boolean;
    }): Promise<TestimonialRecord>;
    update(id: number, data: {
        customer_name?: string;
        rating?: number;
        testimonial?: string;
        service?: string | null;
        review_date?: string | null;
        is_published?: boolean;
    }): Promise<TestimonialRecord | null>;
    delete(id: number): Promise<boolean>;
    upsertGoogle(review: GoogleTestimonialInput): Promise<'created' | 'updated'>;
    listPublic(page: number, limit: number, rating?: number, source?: TestimonialSource): Promise<{
        rows: PublicTestimonial[];
        total: number;
    }>;
}
//# sourceMappingURL=TestimonialRepository.d.ts.map