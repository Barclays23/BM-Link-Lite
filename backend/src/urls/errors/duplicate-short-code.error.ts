export class DuplicateShortCodeError extends Error {
  constructor() {
    super('Generated short code already exists');
    this.name = 'DuplicateShortCodeError';
  }
}
