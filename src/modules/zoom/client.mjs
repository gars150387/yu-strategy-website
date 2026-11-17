export class ZoomClient {
  constructor({ accountId, clientId, clientSecret, hostEmail, fetchImpl = fetch }) {
    this.accountId = accountId;
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.hostEmail = hostEmail;
    this.fetchImpl = fetchImpl;
    this.token = null;
  }

  async getToken() {
    const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
    const response = await this.fetchImpl('https://zoom.us/oauth/token', {
      method: 'POST',
      headers: { authorization: `Basic ${credentials}`, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'account_credentials', account_id: this.accountId })
    });
    if (!response.ok) throw new Error(`Zoom authentication failed (${response.status})`);
    const data = await response.json();
    this.token = data.access_token;
    return this.token;
  }

  async request(path, init = {}) {
    const token = this.token ?? await this.getToken();
    const response = await this.fetchImpl(`https://api.zoom.us/v2${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(init.headers ?? {}) }
    });
    if (!response.ok) throw new Error(`Zoom request failed (${response.status})`);
    return response.json();
  }

  async createMeeting(input) {
    return this.request('/users/me/meetings', { method: 'POST', body: JSON.stringify({
      topic: input.title,
      type: 2,
      start_time: input.startIso,
      duration: input.durationMinutes,
      timezone: input.timezone,
      agenda: input.description,
      settings: { join_before_host: false, waiting_room: true, registrants_email_notification: false }
    }) });
  }

  async updateMeeting(meetingId, input) {
    return this.request(`/meetings/${encodeURIComponent(meetingId)}`, { method: 'PATCH', body: JSON.stringify({
      topic: input.title,
      start_time: input.startIso,
      duration: input.durationMinutes,
      timezone: input.timezone,
      agenda: input.description
    }) });
  }

  async cancelMeeting(meetingId) {
    await this.request(`/meetings/${encodeURIComponent(meetingId)}`, { method: 'DELETE' });
    return { cancelled: true };
  }
}
