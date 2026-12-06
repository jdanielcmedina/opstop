import api from '@/config/api';

export async function fetchAds({ placement, districts = [], limit = 5 } = {}) {
  const params = new URLSearchParams();
  if (placement) params.set('placement', placement);
  if (districts?.length) params.set('districts', districts.join(','));
  params.set('limit', String(limit));
  const res = await api.get(`/ads?${params.toString()}`);
  return res.data?.ads || [];
}

export async function fetchAdsMetrics() {
  const res = await api.get('/ads/metrics');
  return res.data?.ads || [];
}

export async function createAd(payload) {
  const res = await api.post('/ads', payload);
  return res.data?.ad;
}

export async function updateAd(id, payload) {
  const res = await api.put(`/ads/${id}`, payload);
  return res.data?.ad;
}

export async function deactivateAd(id) {
  const res = await api.delete(`/ads/${id}`);
  return res.data;
}

export async function trackAd(id, type) {
  if (!id || !['impression', 'click'].includes(type)) return;
  try {
    await api.post(`/ads/${id}/track`, { type });
  } catch {
    /* non-blocking */
  }
}
