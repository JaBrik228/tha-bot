import { CONTENT_IDS } from '@/core/domain';

export interface ContentMediaAsset {
  key: string;
  fileName: string;
  mimeType: string;
}

export const CONTENT_MEDIA_ASSETS = {
  general: {
    key: 'general',
    fileName: 'general.png',
    mimeType: 'image/png',
  },
  menu: {
    key: 'menu',
    fileName: 'menu.png',
    mimeType: 'image/png',
  },
  reserved: {
    key: CONTENT_IDS.reservationSuccessImage,
    fileName: 'reserved.png',
    mimeType: 'image/png',
  },
  loyaltyCard: {
    key: 'loyalty-card',
    fileName: 'loyalty-card.png',
    mimeType: 'image/png',
  },
  // Temporary local placeholders until dedicated hookah photos are added.
  hookahClassic: {
    key: 'classic_hookah',
    fileName: 'classic_hookah.JPEG',
    mimeType: 'image/jpeg',
  },
  hookahGrapefruit: {
    key: 'grapefruit_hookah',
    fileName: 'grapefruit_hookah.JPEG',
    mimeType: 'image/jpeg',
  },
  hookahPineapple: {
    key: 'pineapple_hookah',
    fileName: 'pineapple_hookah.JPEG',
    mimeType: 'image/jpeg',
  },
  hookahPomegranate: {
    key: 'pomegranate_hookah',
    fileName: 'pomegranate_hookah.JPEG',
    mimeType: 'image/jpeg',
  },
  hookahCloudOfSound: {
    key: 'cloud_of_sound_hookah',
    fileName: 'cloud_of_sound_hookah.PNG',
    mimeType: 'image/png',
  },
  hookahCaribbeanCloud: {
    key: 'caribbean_cloud_hookah',
    fileName: 'caribbean_cloud_hookah.PNG',
    mimeType: 'image/png',
  },
} as const satisfies Record<string, ContentMediaAsset>;

export const CONTENT_MEDIA = {
  interiorsGalleryUrl:
    'https://bbivirys91.wfolio.pro/disk/oblako-zvuka-14-04-2026-x4dt6h',
  mainMenuImageKey: CONTENT_MEDIA_ASSETS.general.key,
  menuCatalogImageKey: CONTENT_MEDIA_ASSETS.menu.key,
  reservationSuccessImageKey: CONTENT_IDS.reservationSuccessImage,
  loyaltyCardImageKey: CONTENT_MEDIA_ASSETS.loyaltyCard.key,
} as const;

export function getBuiltinContentMediaAsset(
  mediaKey: string,
): ContentMediaAsset | undefined {
  return (
    CONTENT_MEDIA_ASSETS[mediaKey as keyof typeof CONTENT_MEDIA_ASSETS] ??
    Object.values(CONTENT_MEDIA_ASSETS).find(
      (asset) => asset.key === mediaKey || asset.fileName === mediaKey,
    )
  );
}
