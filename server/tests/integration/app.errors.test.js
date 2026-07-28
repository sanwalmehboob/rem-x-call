const request = require('supertest');
const app = require('../../src/app');

describe('app-level error handling', () => {
    it('returns a JSON 404 for unknown routes instead of the express HTML page', async () => {
        const res = await request(app).get('/v1/does-not-exist');

        expect(res.status).toBe(404);
        expect(res.headers['content-type']).toMatch(/json/);
        expect(res.body.code).toBe(404);
        expect(res.body.message).toContain('/v1/does-not-exist');
    });

    it('returns a JSON 400 for a malformed request body', async () => {
        const res = await request(app)
            .post('/v1/auth/login')
            .set('Content-Type', 'application/json')
            .send('{"email":');

        expect(res.status).toBe(400);
        expect(res.headers['content-type']).toMatch(/json/);
        expect(res.body.code).toBe(400);
    });
});
