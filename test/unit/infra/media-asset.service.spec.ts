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

    await expect(
      service.resolveForChannel('general', 'telegram'),
    ).resolves.toEqual({
      id: 'general',
      url: 'https://example.com/content-assets/general.png',
      storageKey: 'general',
      mimeType: 'image/png',
      fileName: 'general.png',
      localPath: expect.stringContaining('content'),
    });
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
