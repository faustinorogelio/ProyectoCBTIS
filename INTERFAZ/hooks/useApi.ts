import { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function useApi() {
  const [rateLimited, setRateLimited] = useState(false);
  const [retryAfter, setRetryAfter] = useState(60);

  const fetchApi = async (url: string, options: RequestInit = {}) => {
    const noControl = await AsyncStorage.getItem('no_control');

    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    };

    if (noControl) {
      headers['X-No-Control'] = noControl;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 429) {
      setRetryAfter(60);
      setRateLimited(true);
      return null;
    }

    return response;
  };

  return { fetchApi, rateLimited, setRateLimited, retryAfter };
}