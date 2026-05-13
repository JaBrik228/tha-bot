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
  hookahSlideClassic: {
    key: 'hookah-slide-classic',
    fileName: 'general.png',
    mimeType: 'image/png',
  },
  hookahSlideBright: {
    key: 'hookah-slide-bright',
    fileName: 'menu.png',
    mimeType: 'image/png',
  },
  hookahSlideSignature: {
    key: 'hookah-slide-signature',
    fileName: 'reserved.png',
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
