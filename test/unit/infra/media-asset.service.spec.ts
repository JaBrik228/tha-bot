import { ConfigService } from '@nestjs/config';

import { AppConfig } from '@/config/configuration';
import { MediaAssetsRepository } from '@/infra/db/repositories';
import { MediaAssetService } from '@/infra/media/media-asset.service';

describe('MediaAssetService', () => {
  const mediaAssetsRepository = {
    findById: jest.fn(),
    findByStorageKey: jest.fn(),
  };

  const configService = {
    get: jest.fn(() => 'https://example.com/'),
  };

  const service = new MediaAssetService(
    mediaAssetsRepository as unknown as MediaAssetsRepository,
    configService as unknown as ConfigService<AppConfig, true>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('falls back to bundled content media when database asset is missing', async () => {
    mediaAssetsRepository.findById.mockResolvedValue(null);
    mediaAssetsRepository.findByStorageKey.mockResolvedValue(null);

    const asset = await service.resolveForChannel('general', 'telegram');

    expect(asset).not.toBeNull();

    if (!asset) {
      throw new Error('Expected bundled content media to resolve.');
    }

    expect(asset.id).toBe('general');
    expect(asset.url).toBe('https://example.com/content-assets/general.png');
    expect(asset.storageKey).toBe('general');
    expect(asset.mimeType).toBe('image/png');
    expect(asset.fileName).toBe('general.png');
    expect(asset.localPath).toEqual(expect.stringContaining('content'));
    expect(mediaAssetsRepository.findById).not.toHaveBeenCalled();
    expect(mediaAssetsRepository.findByStorageKey).not.toHaveBeenCalled();
  });

  it('returns null for unknown media keys when database asset is missing', async () => {
    mediaAssetsRepository.findById.mockResolvedValue(null);
    mediaAssetsRepository.findByStorageKey.mockResolvedValue(null);

    await expect(
      service.resolveForChannel('unknown-media', 'telegram'),
    ).resolves.toBeNull();
  });
});
