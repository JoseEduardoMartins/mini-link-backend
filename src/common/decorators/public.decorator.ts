import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Rota sem login: o JwtAuthGuard global deixa passar. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
