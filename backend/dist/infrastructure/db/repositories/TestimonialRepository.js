import { pool, selectRows } from '../pool.js';
const publicColumns = 'id, customer_name, rating, testimonial, service, DATE_FORMAT(review_date, \'%Y-%m-%d\') AS review_date, source';
export class TestimonialRepository {
    async listAdmin(filters) {
        const where = [];
        const params = [];
        if (filters.search) {
            where.push('customer_name LIKE ?');
            params.push(`%${filters.search}%`);
        }
        if (filters.source) {
            where.push('source = ?');
            params.push(filters.source);
        }
        if (filters.rating) {
            where.push('rating = ?');
            params.push(filters.rating);
        }
        if (filters.is_published !== undefined) {
            where.push('is_published = ?');
            params.push(filters.is_published ? 1 : 0);
        }
        const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const count = await selectRows(`SELECT COUNT(*) AS total FROM web_customer_testimonials ${clause}`, params);
        const offset = (filters.page - 1) * filters.limit;
        const rows = await selectRows(`SELECT id, source, google_review_id, google_location_id, google_reviewer_name, customer_name, rating, testimonial, service,
       DATE_FORMAT(review_date, '%Y-%m-%d') AS review_date, is_published, created_at, updated_at
       FROM web_customer_testimonials ${clause} ORDER BY review_date DESC, id DESC LIMIT ? OFFSET ?`, [...params, filters.limit, offset]);
        return { rows, total: Number(count[0]?.total ?? 0) };
    }
    async getById(id) {
        const rows = await selectRows(`SELECT id, source, google_review_id, google_location_id, google_reviewer_name, customer_name, rating, testimonial, service,
       DATE_FORMAT(review_date, '%Y-%m-%d') AS review_date, is_published, created_at, updated_at
       FROM web_customer_testimonials WHERE id = ?`, [id]);
        return rows[0] ?? null;
    }
    async create(data) {
        const [result] = await pool.execute(`INSERT INTO web_customer_testimonials (source, customer_name, rating, testimonial, service, review_date, is_published)
       VALUES ('manual', ?, ?, ?, ?, ?, ?)`, [data.customer_name, data.rating, data.testimonial, data.service ?? null, data.review_date ?? null, data.is_published === false ? 0 : 1]);
        const record = await this.getById(Number(result.insertId));
        if (!record)
            throw new Error('Testimonial could not be loaded after creation');
        return record;
    }
    async update(id, data) {
        const fields = Object.keys(data);
        if (fields.length) {
            await pool.execute(`UPDATE web_customer_testimonials SET ${fields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`, [...fields.map((field) => data[field] === undefined ? null : data[field] === true ? 1 : data[field] === false ? 0 : data[field]), id]);
        }
        return this.getById(id);
    }
    async delete(id) {
        const [result] = await pool.execute('DELETE FROM web_customer_testimonials WHERE id = ?', [id]);
        return Number(result.affectedRows) > 0;
    }
    async upsertGoogle(review) {
        const existing = await selectRows('SELECT id FROM web_customer_testimonials WHERE google_review_id = ?', [review.google_review_id]);
        await pool.execute(`INSERT INTO web_customer_testimonials
       (source, google_review_id, google_location_id, google_reviewer_name, customer_name, rating, testimonial, review_date, is_published)
       VALUES ('google', ?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE google_location_id = VALUES(google_location_id), google_reviewer_name = VALUES(google_reviewer_name),
       customer_name = VALUES(customer_name), rating = VALUES(rating), testimonial = VALUES(testimonial), review_date = VALUES(review_date),
       updated_at = CURRENT_TIMESTAMP`, [review.google_review_id, review.google_location_id, review.google_reviewer_name, review.customer_name, review.rating, review.testimonial, review.review_date]);
        return existing.length ? 'updated' : 'created';
    }
    async listPublic(page, limit, rating, source) {
        const where = ['is_published = 1'];
        const params = [];
        if (rating) {
            where.push('rating = ?');
            params.push(rating);
        }
        if (source) {
            where.push('source = ?');
            params.push(source);
        }
        const clause = `WHERE ${where.join(' AND ')}`;
        const count = await selectRows(`SELECT COUNT(*) AS total FROM web_customer_testimonials ${clause}`, params);
        const rows = await selectRows(`SELECT ${publicColumns} FROM web_customer_testimonials ${clause} ORDER BY review_date DESC, id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
        return { rows, total: Number(count[0]?.total ?? 0) };
    }
}
//# sourceMappingURL=TestimonialRepository.js.map