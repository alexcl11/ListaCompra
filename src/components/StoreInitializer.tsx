'use client';

import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export default function StoreInitializer() {
  const initRealtime = useStore((state) => state.initRealtime);

  useEffect(() => {
    initRealtime();
  }, [initRealtime]);

  return null;
}
