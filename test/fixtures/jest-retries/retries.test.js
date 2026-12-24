jest.retryTimes(2, { retryImmediately: true, logErrorsBeforeRetry: true });
let recoveredAttempts = 0;
let exhaustedAttempts = 0;
test('recovers after one controlled failure', () => {
  expect(++recoveredAttempts).toBeGreaterThan(1);
});
test('exhausts two retries', () => {
  expect(++exhaustedAttempts).toBeGreaterThan(3);
});
test('clean pass', () => { expect(true).toBe(true); });
test.skip('skipped', () => {});
