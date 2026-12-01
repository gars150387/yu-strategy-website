export class ZoomClient {
  constructor({ accountId, clientId, clientSecret, hostEmail, fetchImpl = fetch }) {
    this.accountId = accountId;
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.hostEmail = hostEmail;
    this.fetchImpl = fetchImpl;
    this.token = null;
    this.tokenExpiresAt = 0;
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
    if (!data.access_token) throw new Error('Zoom authentication did not return an access token');
    this.token = data.access_token;
    this.tokenExpiresAt = Date.now() + Math.max(0, Number(data.expires_in ?? 3600) - 60) * 1000;
    return this.token;
  }

  async request(path, init = {}, retried = false) {
    const token = this.token && Date.now() < this.tokenExpiresAt ? this.token : await this.getToken();
    const response = await this.fetchImpl(`https://api.zoom.us/v2${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(init.headers ?? {}) }
    });
    if (response.status === 401 && !retried) {
      this.token = null;
      this.tokenExpiresAt = 0;
      return this.request(path, init, true);
    }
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
