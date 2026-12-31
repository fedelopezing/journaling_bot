import { DomainError } from '../../../../shared/errors/domain.error.js';

export class InvalidCallbackDataError extends DomainError {
  readonly code = 'INVALID_CALLBACK_DATA';

  constructor(message: string) {
    super(message);
  }
}
