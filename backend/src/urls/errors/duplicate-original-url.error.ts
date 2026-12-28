export class DuplicateOriginalUrlError extends Error {
  constructor() {
    super('This user has already shortened the URL');
    this.name = 'DuplicateOriginalUrlError';
  }
}
