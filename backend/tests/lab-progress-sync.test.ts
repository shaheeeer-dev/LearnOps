jest.mock('../src/config/database', () => ({ query: jest.fn(), queryOne: jest.fn() }));
jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
jest.mock('../src/services/docker.service', () => ({ dockerService: { destroyContainer: jest.fn() } }));
jest.mock('../src/services/validation.service', () => ({ validationService: { validate: jest.fn() } }));
jest.mock('../src/services/github.service', () => ({ githubService: { pushProgressCommit: jest.fn() } }));
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { query, queryOne } from '../src/config/database';
import { validationService } from '../src/services/validation.service';
import { githubService } from '../src/services/github.service';
import { dockerService } from '../src/services/docker.service';
import labs from '../src/routes/labs';
import { errorHandler } from '../src/middleware/errorHandler';

it('saves completion before syncing the dashboard and keeps completion when GitHub is unavailable', async () => {
  process.env.JWT_SECRET = 'progress-sync-test-secret';
  const app = express();
  app.use(express.json()); app.use('/labs', labs); app.use(errorHandler);
  (query as jest.Mock).mockResolvedValue([]);
  (queryOne as jest.Mock)
    .mockResolvedValueOnce({ id: 'session', lesson_id: 'lesson', lesson_slug: 'basics', status: 'running', container_id: 'container' })
    .mockResolvedValueOnce({ title: 'Basics' })
    .mockResolvedValueOnce({ started_at: new Date().toISOString() });
  (validationService.validate as jest.Mock).mockResolvedValue({ passed: true, score: 100, output: '', tasks: [] });
  (githubService.pushProgressCommit as jest.Mock).mockImplementation(async () => {
    expect((query as jest.Mock).mock.calls.some(([sql]) => /UPDATE lesson_progress/.test(sql) && /completed_at = NOW/.test(sql))).toBe(true);
    return { commitUrl: null, repositoryCreated: false };
  });
  const result = await request(app).post('/labs/validate')
    .set('Authorization', `Bearer ${jwt.sign({ userId: 'learner' }, process.env.JWT_SECRET)}`)
    .send({ sessionId: 'session' });
  const completionSql = (query as jest.Mock).mock.calls.find(([sql]) => /UPDATE lesson_progress/.test(sql))![0];
  expect(completionSql).not.toMatch(/score\s*=/);
  expect(completionSql).not.toMatch(/quiz_passed\s*=/);
  expect(result.status).toBe(200);
  expect(result.body.passed).toBe(true);
  expect(githubService.pushProgressCommit).toHaveBeenCalledTimes(1);
  expect(dockerService.destroyContainer).toHaveBeenCalledWith('container');
});
