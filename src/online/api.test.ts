import { describe, expect, it } from 'vitest';
import { OnlineError, throwReturnedError } from './api';

describe('refusals answered as data', () => {
  it('become the same error as a raised one', () => {
    expect(() => throwReturnedError({ error: 'ROOM_NOT_FOUND' })).toThrow(new OnlineError('ROOM_NOT_FOUND'));
    expect(() => throwReturnedError({ error: 'ROOM_FULL' })).toThrow(OnlineError);
  });

  it('leave ordinary answers alone', () => {
    expect(() => throwReturnedError({ code: 'ABCDE', phase: 'lobby' })).not.toThrow();
    expect(() => throwReturnedError(null)).not.toThrow();
    expect(() => throwReturnedError([{ error: 'x' }])).not.toThrow();
    expect(() => throwReturnedError('text')).not.toThrow();
  });
});
