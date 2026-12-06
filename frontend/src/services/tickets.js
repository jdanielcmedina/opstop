import api from '@/config/api';

export async function listTickets(params = {}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.limit) qs.set('limit', String(params.limit));
  const res = await api.get(`/tickets?${qs.toString()}`);
  return res.data?.tickets || [];
}

export async function getTicket(id) {
  const res = await api.get(`/tickets/${id}`);
  return res.data?.ticket;
}

export async function createTicket({ category, subject, message }) {
  const res = await api.post('/tickets', { category, subject, message });
  return res.data?.ticket;
}

export async function replyTicket(id, message) {
  const res = await api.post(`/tickets/${id}/messages`, { message });
  return res.data;
}

export async function updateTicketStatus(id, status) {
  const res = await api.patch(`/tickets/${id}`, { status });
  return res.data?.ticket;
}

export async function ticketStats() {
  const res = await api.get('/tickets/stats');
  return res.data?.stats || null;
}
