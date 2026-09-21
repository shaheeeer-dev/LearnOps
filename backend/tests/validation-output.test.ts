jest.mock('../src/config/logger', () => ({ logger: { info: jest.fn(), error: jest.fn() } }));
import { parseValidationOutput } from '../src/services/validation.service';

const complete = 'TASK:T1:First exercise:PASS:Correct\nTASK:T2:Second exercise:PASS:Correct\nLAB_STATUS:COMPLETE\n';
it('accepts a complete successful script with all expected tasks', () => {
  expect(parseValidationOutput(complete, 0, 'standard', 2)).toMatchObject({ passed: true, score: 100 });
});
it.each([
  ['', 0],
  ['LAB_STATUS:COMPLETE\n', 0],
  ['TASK:T1:First exercise:PASS:Correct\nLAB_STATUS:COMPLETE\n', 0],
  [complete, 1],
  [complete, null],
  [complete.replace('T2', 'T1'), 0],
  [complete.replace('T2', 'T3'), 0],
  [complete.replace('T2', 'C2'), 0],
  [complete.replace('LAB_STATUS:COMPLETE\n', ''), 0],
  [complete + 'TASK:malformed\n', 0],
  [complete + 'LAB_STATUS:COMPLETE\n', 0],
] as const)('does not award completion for empty, truncated or failed output %#', (output, exitCode) => {
  expect(parseValidationOutput(output, exitCode, 'standard', 2).passed).toBe(false);
});
it('preserves partial feedback and colons in messages', () => {
  const output = 'TASK:T1:First exercise:PASS:Correct\nTASK:T2:Second exercise:FAIL:Expected: correct answer\nLAB_STATUS:INCOMPLETE\n';
  const result = parseValidationOutput(output, 1, 'standard', 2);
  expect(result).toMatchObject({ passed: false, score: 50 });
  expect(result.tasks[1].message).toBe('Expected: correct answer');
});
it('keeps challenge output compatible', () => {
  expect(parseValidationOutput('TASK:C1:Challenge:PASS:Correct\nCHALLENGE_STATUS:COMPLETE\n', 0, 'challenge'))
    .toMatchObject({ passed: true, score: 100 });
});

it('accepts colons in task descriptions and feedback', () => {
  const result = parseValidationOutput('TASK:C1:Set owner learner:developers:PASS:Owner: correct\nCHALLENGE_STATUS:COMPLETE\n', 0, 'challenge');
  expect(result.passed).toBe(true);
  expect(result.tasks[0].description).toBe('Set owner learner:developers');
});
