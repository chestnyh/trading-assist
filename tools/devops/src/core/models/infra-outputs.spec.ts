import { parseInfraOutputs } from './infra-outputs';

describe('parseInfraOutputs', () => {
  it('accepts outputs that match the contract', () => {
    const raw = {
      containerRegistry: { url: 'registry.example.com', repositories: { api: 'registry.example.com/api' } },
      staticSites: { web: { bucket: 'web-bucket', distributionId: 'E123' } },
    };

    expect(parseInfraOutputs(raw)).toEqual(raw);
  });

  it('allows sections to be missing', () => {
    expect(parseInfraOutputs({})).toEqual({});
  });

  it.each([
    [null, 'must be an object'],
    [{ containerRegistry: { repositories: {} } }, 'containerRegistry.url must be a non-empty string'],
    [{ containerRegistry: { url: 'r', repositories: { api: '' } } }, 'containerRegistry.repositories.api'],
    [{ staticSites: { web: { bucket: 'b' } } }, 'staticSites.web.distributionId'],
  ])('rejects %p', (raw, message) => {
    expect(() => parseInfraOutputs(raw)).toThrow(message);
  });
});
